<?php

namespace Database\Seeders;

use App\Models\JobseekerProfile;
use App\Models\Service;
use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;

class JobseekerSeeder extends Seeder
{
    /**
     * Safe to re-run: users, profiles and services are matched and updated
     * instead of duplicated, so existing seed data picks up the new fields.
     */
    public function run(): void
    {
        $people = [
            [
                'name'       => 'Juan Dela Cruz',
                'barangay'   => 'Muzon',
                'status'     => 'available',
                'photo'      => 'https://i.pravatar.cc/150?img=12',
                'rating'     => 4.8,
                'jobs'       => 52,
                'experience' => '4 years',
                'about'      => 'Local service provider with experience in residential plumbing and basic home repairs. Focused on clear pricing and careful work.',
                'services'   => [
                    ['Plumbing', 450, 'call', '1–2 hrs', 'Professional diagnosis and repair of leaks, clogs, and pipe issues.', 'Initial assessment and minor labor within agreed scope.'],
                    ['Welding',  650, 'job',  '1–3 hrs', 'On-site metal fabrication, repairs, and custom welding work.',        'Assessment and work within agreed scope.'],
                ],
            ],
            [
                'name'       => 'Maria Santos',
                'barangay'   => 'Sapang Palay',
                'status'     => 'busy',
                'photo'      => 'https://i.pravatar.cc/150?img=47',
                'rating'     => 4.5,
                'jobs'       => 31,
                'experience' => '3 years',
                'about'      => 'Reliable home cleaner offering thorough, respectful service for houses and small apartments.',
                'services'   => [
                    ['Home Cleaning', 600, 'day',  '4–6 hrs', 'Full home cleaning including floors, kitchen, bathrooms, and living areas.', 'Cleaning supplies and all rooms within agreed scope.'],
                    ['Laundry',       300, 'load', '2–3 hrs', 'Washing, drying, and folding for household laundry.',                         'Detergent and folding.'],
                ],
            ],
            [
                'name'       => 'Pedro Reyes',
                'barangay'   => 'Tungkong Mangga',
                'status'     => 'available',
                'photo'      => 'https://i.pravatar.cc/150?img=15',
                'rating'     => 4.8,
                'jobs'       => 64,
                'experience' => '6 years',
                'about'      => 'Licensed-level electrical work for homes and small shops. Safe wiring, fixture installation, and troubleshooting.',
                'services'   => [
                    ['Electrical Repair', 550, 'call', '1–2 hrs', 'Troubleshooting and repair of outlets, switches, breakers, and wiring faults.', 'Safety check and minor parts labor.'],
                    ['Welding',           700, 'job',  '2–4 hrs', 'Gate, grille, and frame welding and repair.',                                    'Assessment and work within agreed scope.'],
                ],
            ],
            [
                'name'       => 'Ana Lopez',
                'barangay'   => 'Gaya-gaya',
                'status'     => 'unavailable',
                'photo'      => 'https://i.pravatar.cc/150?img=32',
                'rating'     => 4.2,
                'jobs'       => 18,
                'experience' => '2 years',
                'about'      => 'Detail-oriented cleaner for homes, move-in and move-out cleaning, and post-renovation tidy-ups.',
                'services'   => [
                    ['Home Cleaning', 550, 'day', '4–6 hrs', 'Complete home cleaning with attention to kitchens and bathrooms.', 'Cleaning supplies and all rooms within agreed scope.'],
                ],
            ],
        ];

        foreach ($people as $i => $p) {
            $email = 'seed.jobseeker' . ($i + 1) . '@example.com';

            $user = User::where('email', $email)->first() ?? new User();

            if (!$user->exists) {
                $user->forceFill([
                    'email'    => $email,
                    'password' => Hash::make('password'),
                ]);
            }

            $user->forceFill([
                'name'                => $p['name'],
                'role'                => 'jobseeker',
                'is_verified'         => true,
                'verification_status' => 'approved',
            ])->save();

            JobseekerProfile::updateOrCreate(
                ['user_id' => $user->id],
                [
                    'barangay'            => $p['barangay'],
                    'availability_status' => $p['status'],
                    'photo_path'          => $p['photo'],
                    'rating'              => $p['rating'],
                    'jobs_completed'      => $p['jobs'],
                    'experience'          => $p['experience'],
                    'about'               => $p['about'],
                ]
            );

            foreach ($p['services'] as [$name, $rate, $unit, $duration, $description, $includes]) {
                Service::updateOrCreate(
                    ['user_id' => $user->id, 'name' => $name],
                    [
                        'category'    => $name,
                        'rate'        => $rate,
                        'rate_unit'   => $unit,
                        'duration'    => $duration,
                        'description' => $description,
                        'includes'    => $includes,
                        'is_active'   => true,
                    ]
                );
            }
        }

        // Availability calendar for every jobseeker (new + existing)
        $this->call(JobseekerDetailsSeeder::class);
    }
}
