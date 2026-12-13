<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

// A member's "I'm coming" for a training, keyed like an attendance session (date + session type).
class TrainingSignup extends Model
{
    protected $fillable = ['member_id', 'date', 'session_type_id', 'start_time', 'schedule_slot_id'];

    protected $casts = ['date' => 'date:Y-m-d'];

    public function member()
    {
        return $this->belongsTo(Member::class);
    }
}
