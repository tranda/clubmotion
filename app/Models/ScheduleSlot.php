<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

// A weekly training in a schedule period.
class ScheduleSlot extends Model
{
    public const WEEKDAYS = [1 => 'Monday', 2 => 'Tuesday', 3 => 'Wednesday', 4 => 'Thursday', 5 => 'Friday', 6 => 'Saturday', 7 => 'Sunday'];

    protected $fillable = ['schedule_period_id', 'weekday', 'start_time', 'end_time', 'session_type_id', 'training_type', 'label'];

    protected $casts = ['weekday' => 'integer'];

    public function period()
    {
        return $this->belongsTo(SchedulePeriod::class, 'schedule_period_id');
    }

    public function sessionType()
    {
        return $this->belongsTo(SessionType::class);
    }
}
