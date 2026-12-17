<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        // Reviews that JOBSEEKERS write about CLIENTS (kept apart from `reviews`,
        // which are clients reviewing jobseekers and feed the jobseeker rating).
        Schema::create('client_reviews', function (Blueprint $table) {
            $table->id();
            $table->foreignId('service_request_id')->unique()->constrained()->cascadeOnDelete();
            $table->foreignId('client_id')->constrained('users')->cascadeOnDelete();
            $table->foreignId('jobseeker_id')->constrained('users')->cascadeOnDelete(); // the reviewer
            $table->unsignedTinyInteger('rating');
            $table->text('comment')->nullable();
            $table->timestamps();

            $table->index('client_id');
        });

        // Jobseekers reporting a client
        Schema::create('client_reports', function (Blueprint $table) {
            $table->id();
            $table->foreignId('service_request_id')->constrained()->cascadeOnDelete();
            $table->foreignId('reporter_id')->constrained('users')->cascadeOnDelete();
            $table->foreignId('client_id')->constrained('users')->cascadeOnDelete();
            $table->string('reason');
            $table->text('description')->nullable();
            $table->string('status')->default('open'); // open | reviewing | resolved | dismissed
            $table->timestamps();

            $table->unique(['service_request_id', 'reporter_id']); // one report per job
            $table->index('client_id');
        });

        // Free-text part of a decline ("Write your reason")
        if (!Schema::hasColumn('service_requests', 'decline_note')) {
            Schema::table('service_requests', function (Blueprint $table) {
                $table->text('decline_note')->nullable();
            });
        }
    }

    public function down(): void
    {
        Schema::dropIfExists('client_reports');
        Schema::dropIfExists('client_reviews');

        if (Schema::hasColumn('service_requests', 'decline_note')) {
            Schema::table('service_requests', function (Blueprint $table) {
                $table->dropColumn('decline_note');
            });
        }
    }
};