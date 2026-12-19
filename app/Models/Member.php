<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class Member extends Model
{
    use HasFactory;

    protected $fillable = [
        'name', 'membership_number', 'edbf_id', 'date_of_birth', 'gender', 'address', 'phone', 'email',
        'category_id', 'medical_validity', 'registration_date', 'deactivation_date', 'profile_image_url', 'password_hash', 'is_active', 'image', 'exemption_status'
    ];

    // user_id (the linked login) is set explicitly in code, never from a form.
    protected $hidden = ['password_hash'];

    protected $casts = [
            'user_id' => 'integer', // some database drivers return it as text, and it is compared with ===
            'membership_number' => 'integer', // Ensure Laravel treats it as an integer
            'date_of_birth' => 'date:Y-m-d', // Cast to Carbon and specify the output format
            'medical_validity' => 'date:Y-m-d', // Cast to Carbon and format as date only
            'registration_date' => 'date:Y-m-d',
            'deactivation_date' => 'date:Y-m-d',
            'is_active' => 'boolean',         // Example of casting other types
            'directory_consent' => 'boolean',
            'directory_consent_at' => 'datetime',
            'created_at' => 'datetime',
            'updated_at' => 'datetime',
    ];

    protected static function booted()
    {
        // Default the registration date to today for any newly created member
        // (manual create, join-request approval, imports).
        static::creating(function ($member) {
            if (empty($member->registration_date)) {
                $member->registration_date = now()->toDateString();
            }
        });

        // Keep deactivation_date in step with is_active: default to today when a
        // member becomes inactive, clear it when they are active again.
        static::saving(function ($member) {
            if ($member->is_active) {
                if (!empty($member->deactivation_date)) {
                    $member->deactivation_date = null;
                }
            } elseif (empty($member->deactivation_date) && $member->isDirty('is_active')) {
                $member->deactivation_date = now()->toDateString();
            }
        });
    }

    /**
     * True if the given payment month falls before the member's registration
     * month. Such months are locked for payment editing.
     */
    public function isBeforeRegistration($year, $month)
    {
        if (!$this->registration_date) {
            return false;
        }

        $registered = (int) $this->registration_date->format('Y') * 100 + (int) $this->registration_date->format('n');

        return ((int) $year * 100 + (int) $month) < $registered;
    }

    public function category()
    {
        return $this->belongsTo(MembershipCategory::class, 'category_id', 'id');
    }

    public function user()
    {
        return $this->belongsTo(User::class);
    }

    public function payments()
    {
        return $this->hasMany(MembershipPayment::class)
            ->orderBy('payment_year', 'desc')
            ->orderBy('payment_month', 'desc');
    }

    public function paymentsForYear($year)
    {
        return $this->payments()->where('payment_year', $year);
    }

    public function isExempt()
    {
        return in_array($this->exemption_status, ['pocasni', 'saradnik']);
    }

    public function getExemptDisplayAttribute()
    {
        return $this->exemption_status === 'pocasni' ? 'POC' :
               ($this->exemption_status === 'saradnik' ? 'SAR' : null);
    }

    public function attendanceRecords()
    {
        return $this->hasMany(AttendanceRecord::class);
    }

    public function attendanceSessions()
    {
        return $this->belongsToMany(AttendanceSession::class, 'attendance_records', 'member_id', 'session_id')
            ->withPivot('present')
            ->withTimestamps();
    }

    /**
     * Calculate and return the appropriate category based on age
     */
    public function calculateCategory()
    {
        // If no birth date, return current category or null
        if (!$this->date_of_birth) {
            return $this->category_id;
        }

        // IDBF rule: the age reached during the current calendar year, so the
        // category stays the same for the whole year (not exact age today).
        $age = (int) now()->year - (int) \Carbon\Carbon::parse($this->date_of_birth)->year;

        // Get all age-based categories ordered by range size (narrowest first)
        // This ensures specific categories like "Kadeti" (14-15) match before broader ones like "Premiere" (0-99)
        $ageBasedCategories = MembershipCategory::where('is_age_based', true)
            ->get()
            ->sortBy(function ($category) {
                $minAge = $category->min_age ?? 0;
                $maxAge = $category->max_age ?? 999;
                return $maxAge - $minAge; // Sort by range size (ascending)
            });

        // Find matching category based on age range
        foreach ($ageBasedCategories as $category) {
            $minAge = $category->min_age ?? 0;
            $maxAge = $category->max_age ?? 999;

            if ($age >= $minAge && $age <= $maxAge) {
                return $category->id;
            }
        }

        // If no match found, return null (no category assigned)
        return null;
    }

    /**
     * Get the calculated category relationship
     */
    public function getCalculatedCategoryAttribute()
    {
        $categoryId = $this->calculateCategory();
        return MembershipCategory::find($categoryId);
    }
}