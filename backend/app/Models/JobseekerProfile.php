<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class JobseekerProfile extends Model
{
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

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }
>>>>>>> Stashed changes
}
