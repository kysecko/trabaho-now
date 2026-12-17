<?php

use App\Http\Controllers\Api\Shared\ClientProfileController;
use App\Http\Controllers\Api\Shared\MessageController;
use App\Http\Controllers\Api\Shared\ServiceRequestController;
use Illuminate\Support\Facades\Route;

// Request Lifecycle
Route::get('/requests',                             [ServiceRequestController::class, 'index']);
Route::get('/requests/{serviceRequest}',            [ServiceRequestController::class, 'show']);
Route::post('/requests/{serviceRequest}/accept',    [ServiceRequestController::class, 'accept']);
Route::post('/requests/{serviceRequest}/decline',   [ServiceRequestController::class, 'decline']);
Route::post('/requests/{serviceRequest}/complete',  [ServiceRequestController::class, 'complete']);
Route::post('/requests/{serviceRequest}/cancel',    [ServiceRequestController::class, 'cancel']);
Route::post('/requests', [ServiceRequestController::class, 'store']);

// The client behind a request (jobseeker side): profile + report
Route::get('/requests/{serviceRequest}/client',          [ClientProfileController::class, 'show']);
Route::post('/requests/{serviceRequest}/report-client',  [ClientProfileController::class, 'report'])->middleware('throttle:10,1');

// Chat
Route::get('/requests/{serviceRequest}/messages',   [MessageController::class, 'index']);
Route::post('/requests/{serviceRequest}/messages',  [MessageController::class, 'store']);