<?php

namespace App\Http\Controllers\Api\Shared;

use App\Http\Controllers\Controller;
use App\Models\Service;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;

/**
 * "My Services": a jobseeker manages the services clients see on their profile,
 * in Find Jobseekers, and in the request form.
 */
class ProviderServiceController extends Controller
{
    /** Same list as the category tags on Find Jobseekers, so the filters match. */
    public const CATEGORIES = [
        'Laundry & Cleaning',
        'Cooking & Food',
        'Plumbing',
        'Electrical',
        'Aircon & Appliance',
        'Welding & Metal',
        'Carpentry',
        'Construction',
        'Gardening',
        'Moving & Labor',
        'Computer & IT',
        'Events & Party',
    ];

    private const RATE_UNITS = ['job', 'hour', 'day', 'call'];
    private const MAX_SERVICES = 10;

    public function index(Request $request): JsonResponse
    {
        $services = $this->withCounts(Service::where('user_id', $request->user()->id))
            ->orderByDesc('id')
            ->get()
            ->map(fn (Service $s) => $this->format($s));

        return response()->json([
            'data'       => $services,
            'categories' => self::CATEGORIES,
        ]);
    }

    public function store(Request $request): JsonResponse
    {
        $user = $request->user();

        if (Service::where('user_id', $user->id)->count() >= self::MAX_SERVICES) {
            throw ValidationException::withMessages([
                'title' => 'You can post up to ' . self::MAX_SERVICES . ' services. Edit or remove one first.',
            ]);
        }

        $data = $this->validated($request);

        $service = Service::create([
            'user_id'     => $user->id,
            'name'        => $data['title'],
            'category'    => $data['category'],
            'description' => $data['description'] ?? null,
            'rate'        => $data['rate'],
            'rate_unit'   => $data['rate_unit'],
            'duration'    => $data['duration'] ?? null,
            'includes'    => $data['includes'] ?? null,
            'is_active'   => $data['is_active'] ?? true,
        ]);

        return response()->json(['data' => $this->fresh($service)], 201);
    }

    public function update(Request $request, Service $service): JsonResponse
    {
        $this->authorizeOwner($request, $service);

        $data = $this->validated($request);

        $service->update([
            'name'        => $data['title'],
            'category'    => $data['category'],
            'description' => $data['description'] ?? null,
            'rate'        => $data['rate'],
            'rate_unit'   => $data['rate_unit'],
            'duration'    => $data['duration'] ?? null,
            'includes'    => $data['includes'] ?? null,
            'is_active'   => $data['is_active'] ?? $service->is_active,
        ]);

        return response()->json(['data' => $this->fresh($service)]);
    }

    public function destroy(Request $request, Service $service): JsonResponse
    {
        $this->authorizeOwner($request, $service);

        // A service that already has requests is part of someone's history:
        // hide it from clients instead of deleting it.
        if ($service->serviceRequests()->exists()) {
            $service->update(['is_active' => false]);

            return response()->json([
                'deactivated' => true,
                'message'     => 'This service has past requests, so it was hidden instead of deleted.',
            ]);
        }

        $service->delete();

        return response()->json(['deactivated' => false, 'message' => 'Service deleted.']);
    }

    /* ----------------------------------------------------------------- */

    private function validated(Request $request): array
    {
        return $request->validate([
            'title'       => ['required', 'string', 'min:3', 'max:60'],
            'category'    => ['required', Rule::in(self::CATEGORIES)],
            'description' => ['nullable', 'string', 'max:300'],
            'rate'        => ['required', 'integer', 'min:1', 'max:1000000'],
            'rate_unit'   => ['required', Rule::in(self::RATE_UNITS)],
            'duration'    => ['nullable', 'string', 'max:30'],  // e.g. "1–2 hrs"
            'includes'    => ['nullable', 'string', 'max:300'],
            'is_active'   => ['nullable', 'boolean'],
        ]);
    }

    private function authorizeOwner(Request $request, Service $service): void
    {
        abort_unless($service->user_id === $request->user()->id, 403, 'This is not your service.');
    }

    private function withCounts($query)
    {
        return $query->withCount([
            'serviceRequests as requests_count',
            'serviceRequests as completed_count' => fn ($q) => $q->where('status', 'completed'),
        ]);
    }

    private function fresh(Service $service): array
    {
        return $this->format($this->withCounts(Service::whereKey($service->id))->firstOrFail());
    }

    private function format(Service $s): array
    {
        return [
            'id'              => $s->id,
            'title'           => $s->name,
            'category'        => $s->category,
            'description'     => $s->description,
            'rate'            => (int) $s->rate,
            'rate_unit'       => $s->rate_unit,
            'duration'        => $s->duration,
            'includes'        => $s->includes,
            'is_active'       => (bool) $s->is_active,
            'requests_count'  => (int) ($s->requests_count ?? 0),
            'completed_count' => (int) ($s->completed_count ?? 0),
        ];
    }
}
