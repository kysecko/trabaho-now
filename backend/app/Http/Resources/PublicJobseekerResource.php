<?php

namespace App\Http\Resources;

use Carbon\Carbon;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class PublicJobseekerResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        $profile  = $this->jobseekerProfile;
        $services = $this->services;
        $primary  = $services->first();

<<<<<<< HEAD
<<<<<<< Updated upstream
=======
        $total = (int) ($this->total_requests_count ?? 0);
        $cancelled = (int) ($this->cancelled_requests_count ?? 0);

        // FIX: Only prepend asset() if the path is a local file
        $photoUrl = null;
        if ($profile?->photo_path) {
            $photoUrl = str_starts_with($profile->photo_path, 'http')
                ? $profile->photo_path
                : asset('storage/' . $profile->photo_path);
        }

>>>>>>> origin/main
        return [
            'id'                  => $this->id,
            'name'                => $this->name,
            'is_verified'         => (bool) $this->is_verified,
            'photo_path'          => $profile?->photo_path,
            'photo_url'           => $photoUrl, // Using the fixed logic
            'service'             => $service?->name,
            'barangay'            => $profile?->barangay,
            'availability_status' => $profile?->availability_status ?? 'unavailable',
            'rating'              => round((float) ($profile?->rating ?? 0), 1),
            'jobs'                => (int) ($profile?->jobs_completed ?? 0),
<<<<<<< HEAD
            'cancelRate'          => (float) ($profile?->cancel_rate ?? 0),
            'rate'                => $service?->rate ?? null,
=======
        $total     = (int) ($this->total_requests_count ?? 0);
        $cancelled = (int) ($this->cancelled_requests_count ?? 0);
        $completed = (int) ($this->completed_requests_count ?? 0);
        $finished  = $completed + $cancelled;

        // Only prepend asset() if the path is a local file
        $photoUrl = null;
        if ($profile?->photo_path) {
            $photoUrl = str_starts_with($profile->photo_path, 'http')
                ? $profile->photo_path
                : asset('storage/' . $profile->photo_path);
        }

        return [
            'id'                  => $this->id,
            'name'                => $this->name,
            'is_verified'         => (bool) $this->is_verified,
            'photo_path'          => $profile?->photo_path,
            'photo_url'           => $photoUrl,
            'barangay'            => $profile?->barangay,
            'availability_status' => $profile?->availability_status ?? 'unavailable',
            'rating'              => round((float) ($profile?->rating ?? 0), 1),
            'reviews_count'       => (int) ($this->reviews_received_count ?? 0),
            'about'               => $profile?->about,
            'experience'          => $profile?->experience,

            // Completed jobs come from the profile counter, not the request count
            'completed_jobs'      => (int) ($profile?->jobs_completed ?? 0),
            'jobs'                => (int) ($profile?->jobs_completed ?? 0),
            'cancelRate'          => $total > 0 ? round($cancelled / $total * 100, 1) : 0.0,
            'completion_rate'     => $finished > 0 ? round($completed / $finished * 100) : null,

            // Legacy single-service fields (kept so nothing else breaks)
            'service'             => $primary?->name,
            'rate'                => $primary?->rate,
            'rate_unit'           => $primary?->rate_unit,

            'services' => $services->map(fn($s) => [
                'id'          => $s->id,
                'name'        => $s->name,
                'category'    => $s->category ?? $s->name,
                'title'       => $s->title ?? $s->name,
                'rate'        => $s->rate,
                'rate_unit'   => $s->rate_unit,
                'description' => $s->description,
                'duration'    => $s->duration,
                'includes'    => $s->includes,
            ])->values(),

            'skills'   => $services->pluck('name')->filter()->unique()->values(),
            'coverage' => array_values(array_filter([$profile?->barangay])),

            // Only present on the single-profile endpoint
            'reviews' => $this->whenLoaded('reviewsReceived', fn() =>
                $this->reviewsReceived->map(fn($r) => [
                    'id'            => $r->id,
                    'rating'        => (int) $r->rating,
                    'comment'       => $r->comment,
                    'reviewer_name' => $this->shortName($r->client?->name),
                    'created_at'    => $r->created_at?->toISOString(),
                ])->values()
            ),

            'availability' => $this->when(
                $this->relationLoaded('availabilities'),
                fn() => $this->buildAvailability()
            ),
>>>>>>> Stashed changes
=======
            'cancelRate'          => $total > 0 ? round($cancelled / $total * 100, 1) : 0.0,
            'rate'                => $service?->rate,
            'rate_unit'           => $service?->rate_unit,
            'about'               => $profile?->about,
            'experience'          => $profile?->experience,
            'completed_jobs'      => $this->total_requests_count ?? 0,
            'services'            => $this->services->map(function ($s) {
                return [
                    'id' => $s->id,
                    'name' => $s->name,
                    'rate' => $s->rate
                ];
            }),
>>>>>>> origin/main
        ];
    }

    /** "Ana Reyes" -> "Ana R." */
    private function shortName(?string $name): string
    {
        $parts = preg_split('/\s+/', trim((string) $name), -1, PREG_SPLIT_NO_EMPTY);
        if (empty($parts)) {
            return 'Client';
        }
        return count($parts) > 1
            ? $parts[0] . ' ' . mb_substr(end($parts), 0, 1) . '.'
            : $parts[0];
    }

    /** Calendar rows, with accepted/in-progress job dates forced to "booked". */
    private function buildAvailability(): array
    {
        $map = [];

        foreach ($this->availabilities as $a) {
            $date = $a->date instanceof Carbon ? $a->date->toDateString() : substr((string) $a->date, 0, 10);
            $map[$date] = [
                'date'       => $date,
                'status'     => $a->status,
                'hours'      => $a->hours,
                'start_time' => $a->start_time,
                'end_time'   => $a->end_time,
            ];
        }

        if ($this->relationLoaded('jobRequests')) {
            foreach ($this->jobRequests as $req) {
                if (!$req->scheduled_at) {
                    continue;
                }
                $date = Carbon::parse($req->scheduled_at)->toDateString();
                $map[$date] = [
                    'date'       => $date,
                    'status'     => 'booked',
                    'hours'      => null,
                    'start_time' => null,
                    'end_time'   => null,
                ];
            }
        }

        ksort($map);
        return array_values($map);
    }
}
