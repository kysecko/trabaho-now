<?php

namespace App\Http\Controllers\Api\Shared;

use App\Http\Controllers\Controller;
use App\Models\JobseekerProfile;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

/**
 * Lets one account act as either a client or a jobseeker.
 *
 * `users.role` is treated as the ACTIVE role, so every existing check
 * (RoleRoute, EnsureRole middleware, etc.) keeps working unchanged.
 */
class RoleController extends Controller
{
    public function switch(Request $request): JsonResponse
    {
        $data = $request->validate([
            'role' => ['required', 'in:client,jobseeker'],
        ]);

        $user    = $request->user();
        $current = $user->role instanceof \BackedEnum ? $user->role->value : $user->role;
        $target  = $data['role'];

        // Admins can't switch roles
        if ($current === 'admin') {
            return response()->json(['message' => 'Admin accounts cannot switch roles.'], 403);
        }

        // Already on that role: nothing to do
        if ($target === $current) {
            return response()->json([
                'data'        => $user->toAuthArray(),
                'needs_setup' => false,
            ]);
        }

        $needsSetup = false;

        // Going into the jobseeker role requires approved PROVIDER verification
        // (ID + NBI clearance + skills), which is stricter than client verification.
        if ($target === 'jobseeker') {
            $status = $user->providerVerificationStatus(); // none | pending | approved | rejected

            if ($status !== 'approved') {
                return response()->json([
                    'message' => $status === 'pending'
                        ? 'Your provider verification is under review. You can offer services once it is approved.'
                        : 'Complete provider verification first to offer services.',
                    'code'                         => $status === 'pending' ? 'verification_pending' : 'verification_required',
                    'provider_verification_status' => $status,
                ], 403);
            }

            // First time as a jobseeker: create the profile row
            // Seed it from the approved provider application (barangay, bio, experience)
            $application = (array) ($user->verificationRequests()
                ->where('role', 'jobseeker')
                ->where('status', 'approved')
                ->latest('id')
                ->first()?->data ?? []);

            $years = $application['experience'] ?? null;

            $profile = JobseekerProfile::firstOrCreate(
                ['user_id' => $user->id],
                [
                    'availability_status' => 'unavailable',
                    'barangay'            => $application['barangay'] ?? null,
                    'about'               => $application['bio'] ?? null,
                    'experience'          => $years !== null ? $years . ' ' . ((int) $years === 1 ? 'year' : 'years') : null,
                ]
            );

            // Send them to profile setup until they list at least one service
            $needsSetup = $profile->wasRecentlyCreated || !$user->services()->exists();
        }

        $user->forceFill(['role' => $target])->save();

        return response()->json([
            'data'        => $user->fresh()->toAuthArray(),
            'needs_setup' => $needsSetup,
        ]);
    }
}