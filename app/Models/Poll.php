<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Poll extends Model
{
    protected $fillable = ['question', 'description', 'anonymous', 'multiple', 'closes_at', 'closed_at', 'created_by'];

    protected $casts = [
        'anonymous' => 'boolean',
        'multiple' => 'boolean',
        'closes_at' => 'datetime',
        'closed_at' => 'datetime',
    ];

    public function options()
    {
        return $this->hasMany(PollOption::class)->orderBy('sort_order')->orderBy('id');
    }

    public function isOpen(): bool
    {
        return $this->closed_at === null && ($this->closes_at === null || $this->closes_at->isFuture());
    }

    public function scopeOpen($query)
    {
        return $query->whereNull('closed_at')->where(fn ($q) => $q->whereNull('closes_at')->orWhere('closes_at', '>', now()));
    }
}
