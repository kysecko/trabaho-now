<?php

use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;
use App\Http\Controllers\Api\Auth\AuthController;
use App\Http\Controllers\Api\Admin\VerificationReviewController;
use App\Http\Controllers\Api\Shared\ServiceRequestController;
use Illuminate\Support\Facades\Broadcast;

// ─────────────────────────────────────────────────────────────
// Run migrations from the browser (for hosts with no shell, e.g. Render free tier).
// Locked: it only runs with ?key=<MIGRATE_KEY>. Set MIGRATE_KEY to a long random
// value in .env / your host's environment, and remove this route once you have a shell.
// Without MIGRATE_KEY the route behaves as if it does not exist.
// ─────────────────────────────────────────────────────────────
Route::get('/run-migrations', function (Request $request) {
    $secret = (string) env('MIGRATE_KEY');

    abort_unless($secret !== '' && hash_equals($secret, (string) $request->query('key')), 404);

    try {
        \Illuminate\Support\Facades\Artisan::call('migrate', ['--force' => true]);
        return response()->json(['message' => 'Migrations ran successfully!']);
    } catch (\Exception $e) {
        return response()->json(['error' => $e->getMessage()], 500);
    }
});

// (The old /test-requests debug route was removed: it was public, ignored login,
//  and queried a column that doesn't exist.)

require __DIR__ . '/api/auth.php';
Broadcast::routes(['middleware' => ['auth:sanctum']]);

// ─────────────────────────────────────────────────────────────
// Public endpoints
// ─────────────────────────────────────────────────────────────
Route::post('/forgot-password', [AuthController::class, 'forgotPassword'])->middleware('throttle:5,1');
Route::post('/reset-password',  [AuthController::class, 'resetPassword'])->middleware('throttle:5,1');

Route::post('/email/otp',        [AuthController::class, 'sendOtp'])->middleware('throttle:3,1');
Route::post('/email/otp/verify', [AuthController::class, 'verifyOtp'])->middleware('throttle:10,1');

Route::prefix('public')->group(function () {
    require __DIR__ . '/api/public.php';
});

// Admin document viewer (Signed URLs)
Route::get(
    '/admin/verifications/{verification}/documents/{key}',
    [VerificationReviewController::class, 'document']
)
    ->name('admin.verifications.document')
    ->middleware('signed');

// Photos a client attached to a request (Signed URLs, so <img src> works without a login header)
Route::get(
    '/requests/{serviceRequest}/photos/{index}',
    [ServiceRequestController::class, 'photo']
)
    ->whereNumber('index')
    ->name('requests.photo')
    ->middleware('signed');

// ─────────────────────────────────────────────────────────────
// Authenticated endpoints
// ─────────────────────────────────────────────────────────────
Route::middleware('auth:sanctum')->group(function () {

    Route::get('/user', fn(Request $request) => response()->json($request->user()->toAuthArray()));

    Route::post('/logout', [AuthController::class, 'logout']);

    Route::middleware('verified')->group(function () {

        // Shared routes (verification submission, role switching)
        require __DIR__ . '/api/shared.php';

        // Anything that needs an approved identity goes here
        Route::middleware('verified.identity')->group(function () {

            // Request lifecycle, client profile & chat
            require __DIR__ . '/api/requests.php';

            // Uncomment these once you move your client/jobseeker specific routes out
            // require __DIR__ . '/api/client.php';
            // require __DIR__ . '/api/jobseeker.php';
        });

        // Admin routes
        Route::prefix('admin')->middleware('role:admin')->group(function () {
            require __DIR__ . '/api/admin.php';
        });
    });
});
