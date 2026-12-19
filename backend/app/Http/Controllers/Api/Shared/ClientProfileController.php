<?php

namespace App\Http\Controllers\Api\Shared;

use App\Http\Controllers\Controller;
use App\Models\ClientReport;
use App\Models\ClientReview;
use App\Models\ServiceRequest;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

/**
 * What a jobseeker sees about the client behind a request, and reporting that client.
 * Only the jobseeker the request was sent to (or an admin) can use these.
 */
class ClientProfileController extends Controller
{
    public const REPORT_REASONS = [
        'Client is unresponsive / no-show',
        'Payment issues / refused to pay',
        'Inappropriate behavior / harassment',
        'Suspected scam or fake account',
        'Other issue',
    ];

    public function show(Request $request, ServiceRequest $serviceRequest): JsonResponse
    {
        $this->authorizeJobseeker($request->user(), $serviceRequest);

        $client = User::findOrFail($serviceRequest->client_id);

        // Reliability, from the client's own request history
        $history      = ServiceRequest::where('client_id', $client->id);
        $completed    = (clone $history)->where('status', 'completed')->count();
        $cancelled    = (clone $history)->where('status', 'cancelled')->where('cancelled_by_role', 'client')->count();
        $total        = (clone $history)->count();
        $finished     = $completed + $cancelled;

        $completionRate   = $finished > 0 ? (int) round($completed / $finished * 100) : null;
        $cancellationRate = $total > 0 ? (int) round($cancelled / $total * 100) : null;

        // Reviews written by jobseekers about this client
        $reviewQuery = ClientReview::where('client_id', $client->id);
        $average     = $reviewQuery->avg('rating');
        $count       = $reviewQuery->count();

        $reviews = ClientReview::where('client_id', $client->id)
            ->with(['reviewer:id,name', 'serviceRequest:id,title'])
            ->latest()
            ->limit(10)
            ->get()
            ->map(fn (ClientReview $r) => [
                'id'            => $r->id,
                'reviewer_name' => $this->shortName($r->reviewer?->name),
                'rating'        => (int) $r->rating,
                'comment'       => $r->comment,
                'job'           => $r->serviceRequest?->title,
                'created_at'    => $r->created_at?->toISOString(),
            ]);

        // Barangay comes from the client's approved verification, when there is one
        $verification = $client->verificationRequests()->where('status', 'approved')->latest('id')->first();
        $barangay     = (array) ($verification?->data ?? []);
        $location     = !empty($barangay['barangay']) ? 'Brgy. ' . $barangay['barangay'] . ', Sta. Maria, Bulacan' : null;

        return response()->json([
            'data' => [
                'id'               => $client->id,
                'name'             => $client->name,
                'is_verified'      => (bool) $client->is_verified,
                'member_since'     => $client->created_at?->toISOString(),
                'location'         => $location,
                'about'            => null, // clients don't have a bio yet
                'average_rating'   => $average !== null ? round((float) $average, 1) : null,
                'reviews_count'    => $count,
                'completion_rate'  => $completionRate,
                'cancellation_rate'=> $cancellationRate,
                'reviews'          => $reviews,
            ],
        ]);
    }

    public function report(Request $request, ServiceRequest $serviceRequest): JsonResponse
    {
        $user = $request->user();
        $this->authorizeJobseeker($user, $serviceRequest);

        $validated = $request->validate([
            'reason'      => ['required', Rule::in(self::REPORT_REASONS)],
            'description' => ['nullable', 'string', 'max:1000', 'required_if:reason,Other issue'],
        ]);

        $already = ClientReport::where('service_request_id', $serviceRequest->id)
            ->where('reporter_id', $user->id)
            ->exists();

        if ($already) {
            return response()->json(['message' => 'You already reported this client for this request.'], 409);
        }

        ClientReport::create([
            'service_request_id' => $serviceRequest->id,
            'reporter_id'        => $user->id,
            'client_id'          => $serviceRequest->client_id,
            'reason'             => $validated['reason'],
            'description'        => $validated['description'] ?? null,
            'status'             => 'open',
        ]);

        return response()->json(['message' => 'Report received.'], 201);
    }

    private function authorizeJobseeker($user, ServiceRequest $serviceRequest): void
    {
        $role = $user->role instanceof \BackedEnum ? $user->role->value : $user->role;

        if ($user->id !== $serviceRequest->jobseeker_id && $role !== 'admin') {
            abort(403, 'You are not authorized to view this client.');
        }
    }

    /** "Ana Reyes" -> "Ana R." */
    private function shortName(?string $name): string
    {
        $parts = preg_split('/\s+/', trim((string) $name), -1, PREG_SPLIT_NO_EMPTY);
        if (empty($parts)) {
            return 'Jobseeker';
        }
        return count($parts) > 1 ? $parts[0] . ' ' . mb_substr(end($parts), 0, 1) . '.' : $parts[0];
    }
}