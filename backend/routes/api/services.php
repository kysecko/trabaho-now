<?php

use App\Http\Controllers\Api\Shared\ProviderServiceController;
use Illuminate\Support\Facades\Route;

// "My Services": only a jobseeker (active role) manages their own services
Route::middleware('role:jobseeker')->group(function () {
    Route::get('/my-services',              [ProviderServiceController::class, 'index']);
    Route::post('/my-services',             [ProviderServiceController::class, 'store']);
    Route::put('/my-services/{service}',    [ProviderServiceController::class, 'update']);
    Route::delete('/my-services/{service}', [ProviderServiceController::class, 'destroy']);
});
