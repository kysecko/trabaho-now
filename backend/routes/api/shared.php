<?php

use App\Http\Controllers\Api\Shared\RoleController;
use App\Http\Controllers\Api\Shared\VerificationController;
use Illuminate\Support\Facades\Route;

Route::get('/verification', [VerificationController::class, 'show']);
Route::post('/verification', [VerificationController::class, 'store'])->middleware('throttle:5,1');

// Switch the active role (client <-> jobseeker) for the same account
Route::post('/role/switch', [RoleController::class, 'switch'])->middleware('throttle:10,1');