<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class TrainingCancellation extends Model
{
    protected $fillable = ['date', 'session_type_id', 'start_time', 'reason', 'cancelled_by'];

    public function canceller()
    {
        return $this->belongsTo(User::class, 'cancelled_by');
    }
}
