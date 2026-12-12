<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class JobseekerProfile extends Model
{
<<<<<<< HEAD
<<<<<<< Updated upstream
    //
=======
    protected $fillable = [
        'user_id',
        'photo_path',
        'barangay',
        'availability_status',
        'rating',
        'jobs_completed',
        'about',
        'experience',
    ];

    protected function casts(): array
    {
        return [
            'rating' => 'float',
            'jobs_completed' => 'integer',
        ];
    }

=======
    // Add the columns you actually have, e.g.:
    protected $fillable = [
        'user_id',
        'profession',
        'location',
        'rating',
        'rate',
        'rate_unit',
        'availability_status',
    ];

>>>>>>> origin/main
    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }
<<<<<<< HEAD
>>>>>>> Stashed changes
=======
>>>>>>> origin/main
}
