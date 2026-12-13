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

    // Of the periods covering a day, the shortest applies (e.g. a holiday break inside Winter);
    // between periods of the same length, the one added last.
    public static function inPriorityOrder($periods)
    {
        return $periods->sortBy([fn ($a, $b) => $a->dayCount() <=> $b->dayCount(), fn ($a, $b) => $b->id <=> $a->id])->values();
    }

    public function dayCount(): int
    {
        return count($this->monthDays());
    }

    // Every MM-DD of a leap year the period covers.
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
