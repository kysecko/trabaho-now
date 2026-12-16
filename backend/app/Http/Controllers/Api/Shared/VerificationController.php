<?php

namespace App\Http\Controllers\Api\Shared;

use App\Models\VerificationRequest;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Arr;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;

class VerificationController
{
    private const CLIENT_DOCS = ['govId', 'selfie', 'residency'];
    private const JOBSEEKER_DOCS = ['govId', 'selfie', 'residency', 'nbi'];

    private const TEXT_FIELDS = [
        'email', 'firstName', 'middleName', 'lastName', 'gender', 'mobile',
        'street', 'barangay', 'zip',
    ];
    private const JOBSEEKER_TEXT_FIELDS = ['skill', 'experience', 'bio'];

    /** The current user's latest verification request (or null). */
    public function show(Request $request): JsonResponse
    {
        $user   = $request->user();
        $latest = $user->verificationRequests()->latest('id')->first();

        return response()->json([
            'data' => $latest ? [
                'status' => $latest->status,
                'rejection_reason' => $latest->rejection_reason,
                'submitted_at' => $latest->created_at,
                'reviewed_at' => $latest->reviewed_at,
                'role' => $latest->role instanceof \BackedEnum ? $latest->role->value : $latest->role,
            ] : null,
            // Provider (jobseeker) verification is tracked separately from client verification
            'provider_status' => $user->providerVerificationStatus(),
        ]);
    }

    /**
     * Submit (or resubmit after a rejection) a verification request.
     *
     * Three cases:
     *  1. Normal: the user's current role decides the form (client or jobseeker).
     *  2. Not verified yet, but sends role=jobseeker: they apply as a provider right
     *     away (full form incl. NBI). One approval then covers both roles.
     *  3. Upgrade: a client whose ID is already approved sends role=jobseeker. They
     *     only add the NBI clearance + skills; their earlier documents are reused and
     *     users.verification_status is NOT touched, so they stay verified as a client.
     */
    public function store(Request $request): JsonResponse
    {
        $user = $request->user();
        // role is cast to the UserRole enum; the server decides the flow, never the client
        $current = $user->role instanceof \BackedEnum ? $user->role->value : $user->role;
        abort_unless(in_array($current, ['client', 'jobseeker'], true), 403);

        $wantsProvider = $request->input('role') === 'jobseeker';
        $status        = $user->verification_status ?? 'none';
        $baseApproved  = $user->is_verified || $status === 'approved';

        $isUpgrade = $baseApproved && $wantsProvider && $current === 'client';

        if ($isUpgrade) {
            if (in_array($user->providerVerificationStatus(), ['pending', 'approved'], true)) {
                return response()->json([
                    'message' => 'Your provider verification is already submitted or approved.',
                ], 409);
            }
        } elseif ($baseApproved || $status === 'pending') {
            return response()->json([
                'message' => 'Your verification is already submitted or approved.',
            ], 409);
        }

        $role        = $wantsProvider ? 'jobseeker' : $current;
        $isJobseeker = $role === 'jobseeker';

        if ($isUpgrade) {
            $docKeys = ['nbi'];
            $rules = [
                'skill' => ['required', 'string', 'max:100'],
                'experience' => ['required', 'integer', 'min:0', 'max:60'],
                'bio' => ['nullable', 'string', 'max:1000'],
            ];
            $fields = self::JOBSEEKER_TEXT_FIELDS;
        } else {
            $docKeys = $isJobseeker ? self::JOBSEEKER_DOCS : self::CLIENT_DOCS;
            $rules = [
                'email' => ['required', 'email', 'max:255'],
                'firstName' => ['required', 'string', 'max:100'],
                'middleName' => ['required', 'string', 'max:100'],
                'lastName' => ['required', 'string', 'max:100'],
                'gender' => ['required', 'in:Male,Female,Prefer not to say'],
                // remove the age rule if you don't want to enforce 18+
                'mobile' => ['required', 'string', 'max:20'],
                'street' => ['required', 'string', 'max:255'],
                'barangay' => ['required', 'string', 'max:100'],
                'zip' => ['required', 'string', 'max:10'],
            ];

            if ($isJobseeker) {
                $rules += [
                    'skill' => ['required', 'string', 'max:100'],
                    'experience' => ['required', 'integer', 'min:0', 'max:60'],
                    'bio' => ['nullable', 'string', 'max:1000'],
                ];
            }
            $fields = array_merge(self::TEXT_FIELDS, $isJobseeker ? self::JOBSEEKER_TEXT_FIELDS : []);
        }

        foreach ($docKeys as $key) {
            $rules["documents.$key"] = ['required', 'file', 'mimes:jpg,jpeg,png,pdf', 'max:5120']; // 5 MB
        }

        $validated = $request->validate($rules);
        $data      = Arr::only($validated, $fields);

        // Upgrade: reuse the identity details + documents from the approved client request
        $previousData = [];
        $previousDocs = [];
        if ($isUpgrade) {
            $previous = $user->verificationRequests()
                ->where('status', 'approved')
                ->latest('id')
                ->first();

            $previousData = (array) ($previous?->data ?? []);
            $previousDocs = (array) ($previous?->documents ?? []);
        }

        $stored = [];

        try {
            DB::transaction(function () use ($request, $user, $role, $docKeys, $data, $isUpgrade, $previousData, $previousDocs, &$stored) {
                foreach ($docKeys as $key) {
                    // private disk: not reachable through a public URL
                    $stored[$key] = $request->file("documents.$key")
                        ->store("verifications/{$user->id}", 'local');
                }

                VerificationRequest::create([
                    'user_id' => $user->id,
                    'role' => $role,
                    'status' => 'pending',
                    'data' => array_merge($previousData, $data),
                    'documents' => array_merge($previousDocs, $stored),
                ]);

                // Upgrades must not downgrade the user's existing client verification
                if (!$isUpgrade) {
                    $user->forceFill([
                        'verification_status' => 'pending',
                        'rejection_reason' => null,
                    ])->save();
                }
            });
        } catch (\Throwable $e) {
            foreach ($stored as $path) {
                Storage::disk('local')->delete($path);
            }
            throw $e;
        }

        return response()->json([
            'message' => $isUpgrade
                ? 'Provider application submitted. We will review it within 24–48 hours.'
                : 'Verification submitted. We will review it within 24–48 hours.',
            'data' => $user->fresh()->toAuthArray(), // same shape as /api/user (see User model)
        ], 201);
    }
}