<?php

namespace App\Http\Controllers\Api\Shared;

use App\Http\Controllers\Controller;
use App\Models\JobseekerAvailability;
use App\Models\RequestEvent;
use App\Models\Service;
use App\Models\ServiceRequest;
use Carbon\Carbon;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Facades\URL;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;

class ServiceRequestController extends Controller
{
    public function index(Request $request)
    {
        $user = $request->user();

        $role = $user->role instanceof \BackedEnum
            ? $user->role->value
            : $user->role;

        $column = $role === 'jobseeker'
            ? 'jobseeker_id'
            : 'client_id';

        $query = ServiceRequest::with([
            'client:id,name',
            'jobseeker:id,name',
            'service:id,name,duration,rate,rate_unit',
            'events',
        ])
            ->withCount('messages')
            ->latest();

        if ($role !== 'admin') {
            $query->where($column, $user->id);
        }

        $query->when(
            $request->query('status'),
            fn ($q, $status) => $q->where('status', $status)
        );

        $page = $query->paginate(20);

        $page->getCollection()->each(
            fn (ServiceRequest $sr) => $this->present($sr, $user)
        );

        return $page;
    }

    public function show(Request $request, ServiceRequest $serviceRequest)
    {
        $this->authorizeParty($request->user(), $serviceRequest);

        return $this->present(
            $serviceRequest->load([
                'client',
                'jobseeker',
                'service',
                'events',
                'messages.sender',
            ]),
            $request->user()
        );
    }

    public function store(Request $request)
    {
        $user = $request->user();

        $validated = $request->validate([
            'jobseeker_id' => [
                'required',
                'integer',
                Rule::exists('users', 'id')
                    ->where('is_verified', true),
                Rule::notIn([$user->id]),
            ],

            'service_id' => [
                'required',
                'integer',
                Rule::exists('services', 'id')->where(fn ($q) => $q
                    ->where('user_id', $request->input('jobseeker_id'))
                    ->where('is_active', true)),
            ],

            'title' => ['required', 'string', 'max:255'],
            'description' => ['nullable', 'string', 'max:2000'],
            'address' => ['required', 'string', 'max:255'],
            'barangay' => ['nullable', 'string', 'max:255'],
            'scheduled_at' => ['required', 'date', 'after:now'],
            'quantity' => ['nullable', 'integer', 'min:1', 'max:100'],

            'subcategories' => ['nullable', 'array', 'max:20'],
            'subcategories.*' => ['string', 'max:100'],

            'is_urgent' => ['nullable', 'boolean'],
            'contact_number' => ['required', 'string', 'max:20'],
            'instructions' => ['nullable', 'string', 'max:1000'],
            'alt_date' => ['nullable', 'date', 'after_or_equal:today'],
            'alt_time' => ['nullable', 'date_format:H:i'],

            'payment_method' => [
                'nullable',
                Rule::in(['Cash after service', 'GCash', 'Maya']),
            ],

            'payment_note' => ['nullable', 'string', 'max:255'],

            // Maximum of 5 photos, 5 MB each.
            'photos' => ['nullable', 'array', 'max:5'],
            'photos.*' => ['image', 'max:5120'],
        ]);

        $service = Service::findOrFail($validated['service_id']);

        $quantity = (int) ($validated['quantity'] ?? 1);

        $scheduled = Carbon::parse($validated['scheduled_at']);

        $date = $scheduled->toDateString();

        // Check if the provider is unavailable on the selected date.
        $unavailable =
            JobseekerAvailability::where(
                'user_id',
                $validated['jobseeker_id']
            )
                ->whereDate('date', $date)
                ->whereIn('status', ['booked', 'off'])
                ->exists()

            || ServiceRequest::where(
                'jobseeker_id',
                $validated['jobseeker_id']
            )
                ->whereIn('status', ['accepted', 'in_progress'])
                ->whereDate('scheduled_at', $date)
                ->exists();

        if ($unavailable) {
            throw ValidationException::withMessages([
                'scheduled_at' =>
                    'The provider is not available on that date. Please pick another day.',
            ]);
        }

        $serviceRequest = DB::transaction(function () use (
            $request,
            $user,
            $validated,
            $service,
            $quantity,
            $scheduled
        ) {
            $sr = new ServiceRequest();

            $sr->mergeCasts([
                'subcategories' => 'array',
                'photos' => 'array',
                'is_urgent' => 'boolean',
            ]);

            $sr->forceFill([
                'client_id' => $user->id,
                'jobseeker_id' => $validated['jobseeker_id'],
                'service_id' => $service->id,

                'title' => $validated['title'],
                'description' => $validated['description'] ?? null,

                'address' => $validated['address'],
                'barangay' => $validated['barangay'] ?? null,

                'scheduled_at' => $scheduled,
                'quantity' => $quantity,

                'subcategories' => $validated['subcategories'] ?? [],

                'is_urgent' => (bool) (
                    $validated['is_urgent'] ?? false
                ),

                'contact_number' => $validated['contact_number'],
                'instructions' => $validated['instructions'] ?? null,

                'alt_date' => $validated['alt_date'] ?? null,
                'alt_time' => $validated['alt_time'] ?? null,

                'payment_method' =>
                    $validated['payment_method'] ?? 'Cash after service',

                'payment_note' => $validated['payment_note'] ?? null,

                // Calculate the price using the service rate.
                'agreed_rate' => $service->rate * $quantity,

                'status' => 'pending',
            ])->save();

            /*
             * PHOTO UPLOAD
             *
             * Uses PHOTO_DISK from the Laravel environment.
             * Set PHOTO_DISK=supabase on Render.
             *
             * Files are stored in:
             * service-requests/{request_id}/
             */
            if ($request->hasFile('photos')) {
                $disk = config(
                    'filesystems.request_photos_disk',
                    'local'
                );

                $paths = [];

                foreach ($request->file('photos') as $file) {
                    // IMPORTANT: use $disk, not the hardcoded 'local'.
                    $path = $file->store(
                        "service-requests/{$sr->id}",
                        $disk
                    );

                    if (! $path) {
                        throw new \RuntimeException(
                            'Unable to upload request photo.'
                        );
                    }

                    $paths[] = $path;
                }

                $sr->forceFill([
                    'photos' => $paths,
                ])->save();
            }

            RequestEvent::create([
                'service_request_id' => $sr->id,
                'actor_id' => $user->id,
                'actor_role' => 'client',
                'type' => 'created',
            ]);

            return $sr;
        });

        return response()->json(
            $serviceRequest->load('jobseeker:id,name'),
            201
        );
    }

    public function accept(
        Request $request,
        ServiceRequest $serviceRequest
    ) {
        return $this->transition(
            $request,
            $serviceRequest,
            'accepted',
            ['pending']
        );
    }

    public function decline(
        Request $request,
        ServiceRequest $serviceRequest
    ) {
        $validated = $request->validate([
            'reason' => ['nullable', 'string', 'max:80'],
            'note' => ['nullable', 'string', 'max:500'],
        ]);

        return $this->transition(
            $request,
            $serviceRequest,
            'declined',
            ['pending'],
            [
                'decline_reason' => $validated['reason'] ?? null,
                'decline_note' => $validated['note'] ?? null,
            ]
        );
    }

    public function complete(
        Request $request,
        ServiceRequest $serviceRequest
    ) {
        return $this->transition(
            $request,
            $serviceRequest,
            'completed',
            ['accepted', 'in_progress'],
            [
                'completed_at' => now(),
            ]
        );
    }

    public function cancel(
        Request $request,
        ServiceRequest $serviceRequest
    ) {
        $validated = $request->validate([
            'reason' => 'required|string|max:80',
            'note' => 'nullable|string|max:500',
        ]);

        $user = $request->user();

        $role = $user->role instanceof \BackedEnum
            ? $user->role->value
            : $user->role;

        return DB::transaction(function () use (
            $serviceRequest,
            $user,
            $role,
            $validated
        ) {
            $locked = ServiceRequest::whereKey(
                $serviceRequest->id
            )
                ->lockForUpdate()
                ->firstOrFail();

            if (! $locked->isOpen()) {
                abort(
                    422,
                    'This request can no longer be cancelled.'
                );
            }

            $this->authorizeParty($user, $locked);

            if (
                $user->id === $locked->jobseeker_id
                && $locked->status === 'pending'
            ) {
                abort(
                    422,
                    'Use decline for pending requests.'
                );
            }

            $actorRole = $user->id === $locked->client_id
                ? 'client'
                : 'jobseeker';

            $isLate = $locked->scheduled_at
                && $locked->scheduled_at->diffInHours(now(), false) > -24;

            $locked->update([
                'status' => 'cancelled',
                'cancelled_at' => now(),
                'cancelled_by' => $user->id,
                'cancelled_by_role' => $actorRole,
                'cancel_reason' => $validated['reason'],
                'cancel_note' => $validated['note'] ?? null,
            ]);

            RequestEvent::create([
                'service_request_id' => $locked->id,
                'actor_id' => $user->id,
                'actor_role' => $actorRole,
                'type' => 'cancelled',

                'details' => [
                    'reason' => $validated['reason'],
                    'note' => $validated['note'] ?? null,
                    'late' => $isLate,
                ],
            ]);

            // TODO: refund credits here once the ledger exists.

            return $locked->fresh();
        });
    }

    private function transition(
        Request $request,
        ServiceRequest $sr,
        string $to,
        array $from,
        array $extra = []
    ) {
        return DB::transaction(function () use (
            $request,
            $sr,
            $to,
            $from,
            $extra
        ) {
            $locked = ServiceRequest::whereKey($sr->id)
                ->lockForUpdate()
                ->firstOrFail();

            $this->authorizeParty(
                $request->user(),
                $locked
            );

            if (! in_array($locked->status, $from, true)) {
                abort(
                    422,
                    "Cannot move request from {$locked->status} to {$to}."
                );
            }

            $user = $request->user();

            $actorRole = $user->id === $locked->jobseeker_id
                ? 'jobseeker'
                : 'client';

            $locked->forceFill(
                array_merge(
                    ['status' => $to],
                    $extra
                )
            )->save();

            RequestEvent::create([
                'service_request_id' => $locked->id,
                'actor_id' => $user->id,
                'actor_role' => $actorRole,
                'type' => $to,
            ]);

            return $locked->fresh();
        });
    }

    /**
     * GET /requests/{serviceRequest}/photos/{index}
     *
     * Streams a request photo through the API.
     * The URL is signed, so an authentication header is not needed.
     *
     * Checks the configured photo disk first, then checks local/public
     * disks for photos uploaded by older versions of the application.
     */
    public function photo(
        ServiceRequest $serviceRequest,
        int $index
    ) {
        $photos = $serviceRequest->photos;

        if (is_string($photos)) {
            $photos = json_decode($photos, true);
        }

        $path = array_values((array) $photos)[$index] ?? null;

        abort_unless($path, 404, 'Photo path not found.');

        // Check Supabase (or whichever disk is configured) first.
        $configuredDisk = config(
            'filesystems.request_photos_disk',
            'local'
        );

        // Keep compatibility with older local/public uploads.
        $disks = array_unique([
            $configuredDisk,
            'local',
            'public',
        ]);

        foreach ($disks as $disk) {
            if (Storage::disk($disk)->exists($path)) {
                return Storage::disk($disk)->response($path);
            }
        }

        abort(404, 'Photo not found in storage.');
    }

    /**
     * Adds the data needed by the frontend:
     * - Signed photo URLs
     * - Decoded subcategory list
     * - Hides the client's phone number from the jobseeker
     *   until the request is accepted.
     */
    private function present(
        ServiceRequest $sr,
        $viewer
    ): ServiceRequest {
        $photos = $sr->photos;

        if (is_string($photos)) {
            $photos = json_decode($photos, true);
        }

        $subs = $sr->subcategories;

        if (is_string($subs)) {
            $subs = json_decode($subs, true);
        }

        // Generate temporary signed URLs for the photos.
        $urls = [];

        foreach (array_values((array) $photos) as $i => $path) {
            $urls[] = URL::temporarySignedRoute(
                'requests.photo',
                now()->addHours(2),
                [
                    'serviceRequest' => $sr->id,
                    'index' => $i,
                ]
            );
        }

        $sr->setAttribute('photo_urls', $urls);

        $sr->setAttribute(
            'subcategory_list',
            array_values((array) $subs)
        );

        // Hide the client's contact number while pending.
        if (
            $viewer->id === $sr->jobseeker_id
            && $sr->status === 'pending'
        ) {
            $sr->setAttribute('contact_number', null);
        }

        return $sr;
    }

    /**
     * Make sure the user belongs to this request.
     */
    private function authorizeParty(
        $user,
        ServiceRequest $sr
    ): void {
        $role = $user->role instanceof \BackedEnum
            ? $user->role->value
            : $user->role;

        if (
            $user->id !== $sr->client_id
            && $user->id !== $sr->jobseeker_id
            && $role !== 'admin'
        ) {
            abort(
                403,
                'You are not authorized to view or modify this request.'
            );
        }
    }
}
