<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

// A part of the year with its own weekly trainings (e.g. Winter 10-01 → 03-31).
// The range repeats every year and may wrap the year end.
class SchedulePeriod extends Model
{
    protected $fillable = ['name', 'start_md', 'end_md'];

    public function slots()
    {
        return $this->hasMany(ScheduleSlot::class)->orderBy('weekday')->orderBy('start_time');
    }

    // True when the date's month-day falls in this period.
    public function covers(string $md): bool
    {
        if ($this->start_md <= $this->end_md) {
            return $md >= $this->start_md && $md <= $this->end_md;
        }
        return $md >= $this->start_md || $md <= $this->end_md; // wraps the year end
    }

    // Every MM-DD of a leap year the period covers (used to check overlaps).
    public function monthDays(): array
    {
        $days = [];
        $d = new \DateTime('2024-01-01');
        for ($i = 0; $i < 366; $i++) {
            $md = $d->format('m-d');
            if ($this->covers($md)) $days[] = $md;
            $d->modify('+1 day');
        }
        return $days;
    }
}
