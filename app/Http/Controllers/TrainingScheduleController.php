<?php

namespace App\Http\Controllers;

use App\Models\SchedulePeriod;
use App\Models\ScheduleSlot;
use App\Models\SessionType;
use App\Models\Training;
use App\Models\TrainingSignup;
use App\Models\User;
use Carbon\Carbon;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Schema;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;

// Training schedule (Settings → Training schedule): parts of the year with their weekly
// trainings. Members sign up ("I'm coming") for the next training only; the sign-ups are
// offered to trainers in Attendance as a suggestion.
class TrainingScheduleController extends Controller
{
    // Schedule times are local club times.
    public const TZ = 'Europe/Belgrade';

    // ─── Next training + sign-ups (all members) ──────────────────────────────

    // The next scheduled training: today's one until it ends, then the following one.
    public static function nextOccurrence(?Carbon $now = null): ?array
    {
        if (!self::ready()) return null;

        $now = $now ?: Carbon::now(self::TZ);
        $periods = SchedulePeriod::inPriorityOrder(SchedulePeriod::with('slots.sessionType')->get());
        if ($periods->isEmpty()) return null;

        for ($i = 0; $i <= 14; $i++) {
            $day = $now->copy()->startOfDay()->addDays($i);
            $period = $periods->first(fn ($p) => $p->covers($day->format('m-d')));
            if (!$period) continue;

            foreach ($period->slots->where('weekday', $day->dayOfWeekIso) as $slot) {
                $ends = $day->copy()->setTimeFromTimeString($slot->end_time ?: $slot->start_time);
                if ($ends->lte($now)) continue;
                return self::formatOccurrence($slot, $day);
            }
        }
        return null;
    }

    // Home page card: the next training, who is coming, and whether the user signed up.
    public static function homeCard(User $user): ?array
    {
        $next = self::nextOccurrence();
        if (!$next) return null;

        $signups = TrainingSignup::with('member:id,name')
            ->where('date', $next['date'])
            ->where('session_type_id', $next['session_type']['id'])
            ->where('start_time', self::dbTime($next['start']))
            ->orderBy('created_at')
            ->get();

        $member = $user->member;

        return $next + [
            'coming' => $signups->map(fn ($s) => ['id' => $s->member_id, 'name' => $s->member->name ?? '?'])->values(),
            'mine' => $member ? $signups->contains('member_id', $member->id) : false,
            'can_sign_up' => $member && $member->is_active,
        ];
    }

    public function signup(Request $request)
    {
        [$member, $next] = $this->signupTarget($request);

        TrainingSignup::firstOrCreate(
            ['member_id' => $member->id, 'date' => $next['date'], 'session_type_id' => $next['session_type']['id'], 'start_time' => self::dbTime($next['start'])],
            ['schedule_slot_id' => $next['slot_id']]
        );

        return back();
    }

    public function cancel(Request $request)
    {
        [$member, $next] = $this->signupTarget($request);

        TrainingSignup::where('member_id', $member->id)
            ->where('date', $next['date'])
            ->where('session_type_id', $next['session_type']['id'])
            ->where('start_time', self::dbTime($next['start']))
            ->delete();

        return back();
    }

    // The signed-in member and the next training, checked against what the page showed.
    private function signupTarget(Request $request): array
    {
        $data = $request->validate([
            'date' => 'required|date_format:Y-m-d',
            'session_type_id' => 'required|integer',
            'start' => 'required|date_format:H:i',
        ]);

        $member = $request->user()->member;
        if (!$member || !$member->is_active) {
            abort(403, 'Only active members can sign up for trainings.');
        }

        $next = self::nextOccurrence();
        if (!$next || $next['date'] !== $data['date'] || $next['session_type']['id'] !== (int) $data['session_type_id'] || $next['start'] !== $data['start']) {
            throw ValidationException::withMessages(['signup' => 'The next training has changed. Please refresh the page.']);
        }

        return [$member, $next];
    }

    // ─── Settings → Training schedule ────────────────────────────────────────

    public function index()
    {
        if (!self::ready()) {
            return Inertia::render('Settings/TrainingSchedule', ['ready' => false]);
        }

        return Inertia::render('Settings/TrainingSchedule', [
            'ready' => true,
            'periods' => ($all = SchedulePeriod::with('slots.sessionType')->orderBy('start_md')->get())->map(fn ($p) => [
                'id' => $p->id,
                'name' => $p->name,
                'start_md' => $p->start_md,
                'end_md' => $p->end_md,
                'overrides' => $this->overriddenBy($p, $all),
                'slots' => $p->slots->map(fn ($s) => [
                    'id' => $s->id,
                    'weekday' => $s->weekday,
                    'start_time' => substr($s->start_time, 0, 5),
                    'end_time' => $s->end_time ? substr($s->end_time, 0, 5) : null,
                    'session_type_id' => $s->session_type_id,
                    'session_type' => $s->sessionType ? ['name' => $s->sessionType->name, 'color' => $s->sessionType->color] : null,
                    'training_type' => $s->training_type,
                    'label' => $s->label,
                ])->values(),
            ])->values(),
            'sessionTypes' => SessionType::orderBy('id')->get(['id', 'name', 'color']),
            'next' => self::nextOccurrence(),
            'uncovered' => $this->uncoveredDays(),
        ]);
    }

    public function storePeriod(Request $request)
    {
        SchedulePeriod::create($this->validatePeriod($request));
        return back()->with('success', 'Period added.');
    }

    public function updatePeriod(Request $request, SchedulePeriod $period)
    {
        $period->update($this->validatePeriod($request, $period));
        return back()->with('success', 'Period saved.');
    }

    public function destroyPeriod(SchedulePeriod $period)
    {
        $period->delete();
        return back()->with('success', 'Period deleted.');
    }

    public function storeSlot(Request $request, SchedulePeriod $period)
    {
        $period->slots()->create($this->validateSlot($request, $period));
        return back()->with('success', 'Training added.');
    }

    public function updateSlot(Request $request, ScheduleSlot $slot)
    {
        $slot->update($this->validateSlot($request, $slot->period, $slot));
        return back()->with('success', 'Training saved.');
    }

    public function destroySlot(ScheduleSlot $slot)
    {
        $slot->delete();
        return back()->with('success', 'Training deleted.');
    }

    // ─── Helpers ─────────────────────────────────────────────────────────────

    private function validatePeriod(Request $request, ?SchedulePeriod $current = null): array
    {
        $data = $request->validate([
            'name' => 'required|string|max:100',
            'start_md' => ['required', 'regex:/^\d{2}-\d{2}$/'],
            'end_md' => ['required', 'regex:/^\d{2}-\d{2}$/'],
        ]);

        foreach (['start_md', 'end_md'] as $field) {
            [$m, $d] = array_map('intval', explode('-', $data[$field]));
            if (!checkdate($m, $d, 2024)) {
                throw ValidationException::withMessages([$field => 'Not a valid day of the year.']);
            }
        }

        return $data;
    }

    private function validateSlot(Request $request, SchedulePeriod $period, ?ScheduleSlot $current = null): array
    {
        $data = $request->validate([
            'weekday' => 'required|integer|between:1,7',
            'start_time' => 'required|date_format:H:i',
            'end_time' => 'nullable|date_format:H:i|after:start_time',
            'session_type_id' => 'required|exists:session_types,id',
            'training_type' => 'nullable|in:' . implode(',', Training::TYPES),
            'label' => 'nullable|string|max:100',
        ]);

        // Several trainings of one type on a day are fine, but not two starting at the same time.
        $clash = $period->slots()
            ->where('weekday', $data['weekday'])
            ->where('session_type_id', $data['session_type_id'])
            ->where('start_time', self::dbTime($data['start_time']))
            ->when($current, fn ($q) => $q->where('id', '!=', $current->id))
            ->exists();
        if ($clash) {
            throw ValidationException::withMessages(['start_time' => 'This day already has a training of this type starting at this time.']);
        }

        $data['start_time'] = self::dbTime($data['start_time']);
        $data['end_time'] = $data['end_time'] ? self::dbTime($data['end_time']) : null;
        return $data;
    }

    // Names of the periods this one takes precedence over on the days they share.
    private function overriddenBy(SchedulePeriod $period, $all): array
    {
        $ordered = SchedulePeriod::inPriorityOrder($all);
        $rank = $ordered->search(fn ($p) => $p->id === $period->id);
        $days = $period->monthDays();

        return $ordered->slice($rank + 1)
            ->filter(fn ($other) => array_intersect($days, $other->monthDays()))
            ->pluck('name')->values()->all();
    }

    // Days of the year no period covers, as readable ranges ("01-04 → 01-10").
    private function uncoveredDays(): array
    {
        $covered = [];
        foreach (SchedulePeriod::all() as $p) {
            foreach ($p->monthDays() as $md) $covered[$md] = true;
        }
        if (!$covered) return [];

        $ranges = [];
        $start = $prev = null;
        $d = new \DateTime('2024-01-01');
        for ($i = 0; $i < 366; $i++) {
            $md = $d->format('m-d');
            if (!isset($covered[$md])) {
                $start = $start ?? $md;
                $prev = $md;
            } elseif ($start) {
                $ranges[] = $start === $prev ? $start : "$start → $prev";
                $start = null;
            }
            $d->modify('+1 day');
        }
        if ($start) $ranges[] = $start === $prev ? $start : "$start → $prev";
        return $ranges;
    }

    private static function formatOccurrence(ScheduleSlot $slot, Carbon $day): array
    {
        $date = $day->toDateString();
        $trainingId = $slot->training_type && Schema::hasTable('trainings')
            ? Training::where('type', $slot->training_type)->whereDate('training_date', $date)->orderBy('id')->value('id')
            : null;

        return [
            'slot_id' => $slot->id,
            'date' => $date,
            'start' => substr($slot->start_time, 0, 5),
            'end' => $slot->end_time ? substr($slot->end_time, 0, 5) : null,
            'label' => $slot->label,
            'training_type' => $slot->training_type,
            'training_id' => $trainingId,
            'session_type' => [
                'id' => $slot->session_type_id,
                'name' => $slot->sessionType->name ?? '',
                'color' => $slot->sessionType->color ?? '#3B82F6',
            ],
        ];
    }

    // "10:00" or "10:00:00" → "10:00:00", as times are stored.
    public static function dbTime(string $time): string
    {
        return date('H:i:s', strtotime($time));
    }

    // False until both schedule database updates have run on this server.
    public static function ready(): bool
    {
        return Schema::hasTable('training_signups') && Schema::hasColumn('training_signups', 'start_time');
    }
}
