<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('service_requests', function (Blueprint $table) {
            if (!Schema::hasColumn('service_requests', 'quantity')) {
                $table->unsignedInteger('quantity')->default(1);
            }
            if (!Schema::hasColumn('service_requests', 'subcategories')) {
                $table->json('subcategories')->nullable();
            }
            if (!Schema::hasColumn('service_requests', 'is_urgent')) {
                $table->boolean('is_urgent')->default(false);
            }
            if (!Schema::hasColumn('service_requests', 'contact_number')) {
                $table->string('contact_number', 20)->nullable();
            }
            if (!Schema::hasColumn('service_requests', 'instructions')) {
                $table->text('instructions')->nullable();
            }
            if (!Schema::hasColumn('service_requests', 'alt_date')) {
                $table->date('alt_date')->nullable();
            }
            if (!Schema::hasColumn('service_requests', 'alt_time')) {
                $table->string('alt_time', 5)->nullable(); // HH:MM
            }
            if (!Schema::hasColumn('service_requests', 'payment_method')) {
                $table->string('payment_method')->nullable();
            }
            if (!Schema::hasColumn('service_requests', 'payment_note')) {
                $table->string('payment_note')->nullable();
            }
            if (!Schema::hasColumn('service_requests', 'photos')) {
                $table->json('photos')->nullable();
            }
            if (!Schema::hasColumn('service_requests', 'decline_reason')) {
                $table->string('decline_reason', 80)->nullable();
            }
        });
    }

    public function down(): void
    {
        Schema::table('service_requests', function (Blueprint $table) {
            $table->dropColumn([
                'quantity', 'subcategories', 'is_urgent', 'contact_number', 'instructions',
                'alt_date', 'alt_time', 'payment_method', 'payment_note', 'photos', 'decline_reason',
            ]);
        });
    }
};
