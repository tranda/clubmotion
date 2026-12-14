<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

// One "I'm coming" (in) or withdrawal (out) by a member, for the sign-up history.
class TrainingSignupEvent extends Model
{
    protected $fillable = ['date', 'session_type_id', 'start_time', 'member_id', 'action', 'user_id'];

    public function member()
    {
        return $this->belongsTo(Member::class);
    }
}
