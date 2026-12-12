<?php

namespace App\Http\Controllers\Api\Public;

use App\Http\Controllers\Controller;
use App\Http\Resources\PublicJobseekerResource;
use App\Models\JobseekerProfile;
use App\Models\User;
use Illuminate\Http\Request;

class JobseekerController extends Controller
{
    /**
     * Counts used for cancel rate, completion rate and review totals.
     */
    private function counts(): array
    {
        return [
            'jobRequests as total_requests_count',
            'jobRequests as cancelled_requests_count' => fn($q) => $q->where('status', 'cancelled'),
            'jobRequests as completed_requests_count' => fn($q) => $q->where('status', 'completed'),
            'reviewsReceived',
        ];
    }

    public function index(Request $request)
    {
        $perPage = min(max($request->integer('per_page', 8), 1), 30);
        $search  = trim((string) $request->query('q', ''));
        $service = trim((string) $request->query('service', ''));

        $jobseekers = User::query()
            ->where('role', 'jobseeker')
            ->where('is_verified', true)
            ->where('verification_status', 'approved')
<<<<<<< HEAD
<<<<<<< Updated upstream
            ->with(['jobseekerProfile', 'services'])
            ->when($request->query('service'), fn ($q, $service) =>
                $q->whereHas('services', fn ($s) => $s->where('name', $service)))
            ->when($request->boolean('available'), fn ($q) =>
                $q->whereHas('jobseekerProfile', fn ($p) => $p->where('availability_status', 'available')))
=======
            ->with([
                'jobseekerProfile',
                'services' => fn($q) => $q->where('is_active', true)->orderBy('id'),
            ])
            ->withCount($this->counts())
=======
            ->with([
                'jobseekerProfile',
                'services' => fn($q) => $q->where('is_active', true),
            ])
            ->withCount([
                'jobRequests as total_requests_count',
                'jobRequests as cancelled_requests_count' => fn($q) => $q->where('status', 'cancelled'),
            ])
>>>>>>> origin/main

            // Search by worker name or service name
            ->when($search !== '', fn($q) => $q->where(function ($w) use ($search) {
                $w->where('name', 'ilike', "%{$search}%")
                    ->orWhereHas('services', fn($s) => $s
                        ->where('is_active', true)
                        ->where('name', 'ilike', "%{$search}%"));
            }))

            // Category tag (partial match, so "Cleaning" matches "Aircon Cleaning")
            ->when($service !== '', fn($q) => $q->whereHas('services', fn($s) => $s
                ->where('is_active', true)
                ->where('name', 'ilike', "%{$service}%")))

            ->when($request->query('barangay'), fn($q, $b) =>
<<<<<<< HEAD
                $q->whereHas('jobseekerProfile', fn($p) => $p->where('barangay', $b)))

            ->when($request->query('max_rate'), fn($q, $max) =>
                $q->whereHas('services', fn($s) => $s
                    ->where('is_active', true)
                    ->where('rate', '<=', (int) $max)))

            ->when($request->boolean('available'), fn($q) =>
                $q->whereHas('jobseekerProfile', fn($p) => $p->where('availability_status', 'available')))

            // Date filter: hide workers who are booked or marked off that day
            ->when($request->query('date'), fn($q, $date) =>
                $q->whereHas('jobseekerProfile', fn($p) => $p->where('availability_status', '!=', 'unavailable'))
                    ->whereDoesntHave('availabilities', fn($a) => $a
                        ->whereDate('date', $date)
                        ->whereIn('status', ['booked', 'off']))
                    ->whereDoesntHave('jobRequests', fn($r) => $r
                        ->whereIn('status', ['accepted', 'in_progress'])
                        ->whereDate('scheduled_at', $date)))

            ->when($request->query('sort', 'top_rated') === 'top_rated', fn($q) =>
                $q->orderByDesc(
                    JobseekerProfile::select('rating')
                        ->whereColumn('jobseeker_profiles.user_id', 'users.id')
                        ->limit(1)
                ))
>>>>>>> Stashed changes
=======
            $q->whereHas('jobseekerProfile', fn($p) => $p->where('barangay', $b)))

            ->when($request->query('max_rate'), fn($q, $max) =>
            $q->whereHas('services', fn($s) => $s
                ->where('is_active', true)
                ->where('rate', '<=', (int) $max)))

            ->when($request->boolean('available'), fn($q) =>
            $q->whereHas('jobseekerProfile', fn($p) => $p->where('availability_status', 'available')))

            // Date filter: hide workers who already have a booked job that day
            ->when($request->query('date'), fn($q, $date) =>
            $q->whereHas('jobseekerProfile', fn($p) => $p->where('availability_status', '!=', 'unavailable'))
                ->whereDoesntHave('jobRequests', fn($r) => $r
                    ->whereIn('status', ['accepted', 'in_progress'])
                    ->whereDate('scheduled_at', $date)))

            ->when($request->query('sort', 'top_rated') === 'top_rated', fn($q) =>
            $q->orderByDesc(
                JobseekerProfile::select('rating')
                    ->whereColumn('jobseeker_profiles.user_id', 'users.id')
                    ->limit(1)
            ))
>>>>>>> origin/main
            ->latest()
            ->paginate($perPage);

        return PublicJobseekerResource::collection($jobseekers);
    }
<<<<<<< HEAD
<<<<<<< Updated upstream
=======
=======
>>>>>>> origin/main

    // Fills the barangay dropdown from real data
    public function barangays()
    {
        $list = JobseekerProfile::query()
            ->whereNotNull('barangay')
            ->where('barangay', '!=', '')
            ->distinct()
            ->orderBy('barangay')
            ->pluck('barangay');

        return response()->json(['data' => $list]);
    }

    public function show($id)
    {
        $jobseeker = User::query()
            ->where('role', 'jobseeker')
            ->where('is_verified', true)
            ->where('verification_status', 'approved')
            ->with([
                'jobseekerProfile',
<<<<<<< HEAD
                'services' => fn($q) => $q->where('is_active', true)->orderBy('id'),

                // Latest reviews, with the client's name for display
                'reviewsReceived' => fn($q) => $q->with('client:id,name')->latest()->limit(10),

                // Calendar window: this month + the next 3 months
                'availabilities' => fn($q) => $q
                    ->whereDate('date', '>=', now()->startOfMonth())
                    ->whereDate('date', '<=', now()->addMonths(3)->endOfMonth())
                    ->orderBy('date'),

                // Only the dates are exposed (to mark days as booked)
                'jobRequests' => fn($q) => $q
                    ->whereIn('status', ['accepted', 'in_progress'])
                    ->whereNotNull('scheduled_at')
                    ->select('id', 'jobseeker_id', 'scheduled_at'),
            ])
            ->withCount($this->counts())
=======
                'services' => fn($q) => $q->where('is_active', true),
            ])
            ->withCount([
                'jobRequests as total_requests_count',
                'jobRequests as cancelled_requests_count' => fn($q) => $q->where('status', 'cancelled'),
            ])
>>>>>>> origin/main
            ->findOrFail($id);

        return new PublicJobseekerResource($jobseeker);
    }
<<<<<<< HEAD
>>>>>>> Stashed changes
=======
>>>>>>> origin/main
}
