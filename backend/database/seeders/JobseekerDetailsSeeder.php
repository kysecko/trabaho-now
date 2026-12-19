<?php

namespace Database\Seeders;

use App\Models\JobseekerAvailability;
use App\Models\Service;
use App\Models\User;
use Illuminate\Database\Seeder;

class JobseekerDetailsSeeder extends Seeder
{
    /**
     * Safe to re-run. It only fills empty service details and
     * upserts the next 45 days of availability for every jobseeker.
     */
    public function run(): void
    {
        // 1. Fill in service details that are still empty
        Service::query()->whereNull('description')->each(function (Service $s) {
            $s->update([
                'category'    => $s->category ?: $s->name,
                'description' => "Professional {$s->name} service with clear pricing and careful work.",
                'duration'    => '1–2 hrs',
                'includes'    => 'Initial assessment and work within the agreed scope.',
            ]);
        });

        // 2. Availability calendar
        User::query()->where('role', 'jobseeker')->each(function (User $user) {
            for ($i = 0; $i < 45; $i++) {
                $day = now()->addDays($i);

                if ($day->isSunday()) {
                    $row = ['status' => 'off', 'hours' => null, 'start_time' => null, 'end_time' => null];
                } elseif (($i + $user->id) % 6 === 0) {
                    $row = ['status' => 'limited', 'hours' => 4, 'start_time' => '08:00', 'end_time' => '12:00'];
                } else {
                    $row = ['status' => 'available', 'hours' => 8, 'start_time' => '08:00', 'end_time' => '17:00'];
                }

                JobseekerAvailability::updateOrCreate(
                    ['user_id' => $user->id, 'date' => $day->toDateString()],
                    $row
                );
            }
        });
    }
}
