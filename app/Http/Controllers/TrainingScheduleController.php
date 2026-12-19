<?php

namespace App\Http\Controllers;

use App\Models\SchedulePeriod;
use App\Models\ScheduleSlot;
use App\Models\SessionType;
use App\Models\Training;
use App\Models\TrainingCancellation;
use App\Models\TrainingSignup;
use App\Models\TrainingSignupEvent;
use App\Models\User;
use App\Services\OneSignalPush;
use App\Support\Utf8Text;
use Carbon\Carbon;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log;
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
    // A cancelled training is still the next one (members see it is cancelled).
    public static function nextOccurrence(?Carbon $now = null): ?array
    {
        return self::occurrences($now, 14, 1)[0] ?? null;
    }

    // Scheduled trainings from now on, in order, for the next $days days (at most $limit),
    // each with 'cancelled' => ['reason' => …] or null.
    public static function occurrences(?Carbon $now = null, int $days = 14, int $limit = 100): array
    {
        if (!self::ready()) return [];

        $now = $now ?: Carbon::now(self::TZ);
        $periods = SchedulePeriod::inPriorityOrder(SchedulePeriod::with('slots.sessionType')->get());
        if ($periods->isEmpty()) return [];

        $out = [];
        for ($i = 0; $i <= $days && count($out) < $limit; $i++) {
            $day = $now->copy()->startOfDay()->addDays($i);
            $period = $periods->first(fn ($p) => $p->covers($day->format('m-d')));
            if (!$period) continue;

            foreach ($period->slots->where('weekday', $day->dayOfWeekIso)->sortBy('start_time') as $slot) {
                $ends = $day->copy()->setTimeFromTimeString($slot->end_time ?: $slot->start_time);
                if ($ends->lte($now)) continue;
                $out[] = self::formatOccurrence($slot, $day);
                if (count($out) >= $limit) break;
            }
        }

        return self::withCancellations($out);
    }

    private static function withCancellations(array $occurrences): array
    {
        if (!$occurrences || !self::cancellationsReady()) {
            return array_map(fn ($o) => $o + ['cancelled' => null], $occurrences);
        }
        $rows = TrainingCancellation::whereIn('date', array_unique(array_column($occurrences, 'date')))->get()
            ->keyBy(fn ($c) => $c->date . '|' . $c->session_type_id . '|' . substr($c->start_time, 0, 5));

        return array_map(function ($o) use ($rows) {
            $c = $rows[$o['date'] . '|' . $o['session_type']['id'] . '|' . $o['start']] ?? null;
            return $o + ['cancelled' => $c ? ['reason' => $c->reason] : null];
        }, $occurrences);
    }

    public static function cancellationsReady(): bool
    {
        static $ready = null;
        return $ready ??= Schema::hasTable('training_cancellations');
    }

    private static function isStaff(?User $user): bool
    {
        return (bool) $user?->isTrainer();
    }

    // Home page card: the next training, who is coming, and whether the user signed up.
    public static function homeCard(User $user): ?array
    {
        $list = self::occurrences(null, 14, 20);
        $next = $list[0] ?? null;
        if (!$next) return null;

        // When the next training is cancelled, also say when the one after it is.
        $following = null;
        if ($next['cancelled']) {
            foreach (array_slice($list, 1) as $o) {
                if (!$o['cancelled']) { $following = $o; break; }
            }
        }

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
            'can_sign_up' => $member && $member->is_active && !$next['cancelled'],
            'can_cancel' => self::isStaff($user) && self::cancellationsReady(),
            'history_url' => self::isStaff($user) && self::historyReady() ? self::historyUrl($next) : null,
            'following' => $following,
        ];
    }

    public function signup(Request $request)
    {
        [$member, $next] = $this->signupTarget($request);

        $signup = TrainingSignup::firstOrCreate(
            ['member_id' => $member->id, 'date' => $next['date'], 'session_type_id' => $next['session_type']['id'], 'start_time' => self::dbTime($next['start'])],
            ['schedule_slot_id' => $next['slot_id']]
        );
        if ($signup->wasRecentlyCreated) {
            $this->recordSignupChange($member, $next, 'in', $request->user());
        }

        return back();
    }

    public function cancel(Request $request)
    {
        [$member, $next] = $this->signupTarget($request);

        $removed = TrainingSignup::where('member_id', $member->id)
            ->where('date', $next['date'])
            ->where('session_type_id', $next['session_type']['id'])
            ->where('start_time', self::dbTime($next['start']))
            ->delete();
        if ($removed) {
            $this->recordSignupChange($member, $next, 'out', $request->user());
        }

        return back();
    }

    // Sign-up history of one training.
    public static function historyUrl(array $o): string
    {
        $typeId = $o['session_type']['id'] ?? $o['session_type_id'];
        return '/schedule/history?' . http_build_query(['date' => $o['date'], 'session_type_id' => $typeId, 'start' => $o['start']]);
    }

    public static function historyReady(): bool
    {
        static $ready = null;
        return $ready ??= Schema::hasTable('training_signup_events');
    }

    // Keep the sign-up history and tell trainers and admins (not the one who did it).
    private function recordSignupChange($member, array $o, string $action, User $user): void
    {
        if (self::historyReady()) {
            TrainingSignupEvent::create([
                'date' => $o['date'], 'session_type_id' => $o['session_type']['id'], 'start_time' => self::dbTime($o['start']),
                'member_id' => $member->id, 'action' => $action, 'user_id' => $user->id,
            ]);
        }

        if (!OneSignalPush::isConfigured()) return;
        $staff = User::whereHas('role', fn ($q) => $q->whereIn('name', User::TRAINER_ROLES))
            ->where('id', '!=', $user->id)->pluck('id')->all();
        if (!$staff) return;

        $coming = TrainingSignup::where('date', $o['date'])->where('session_type_id', $o['session_type']['id'])
            ->where('start_time', self::dbTime($o['start']))->count();
        $title = OneSignalPush::inEachLanguage(fn () => __($action === 'in' ? ':name is coming' : ":name can't come", ['name' => $member->name]));
        $message = OneSignalPush::inEachLanguage(fn () => self::pushWhen($o) . ' · ' . trans_choice(':count coming|:count coming', $coming));
        try {
            (new OneSignalPush)->toExternalIds($staff, $title, $message, url('/schedule/history'));
        } catch (\Throwable $e) {
            Log::warning('Training sign-up push failed', ['message' => $e->getMessage()]);
        }
    }

    // Trainers and admins: who signed up and withdrew, per training (last 60 days and ahead).
    public function history(Request $request)
    {
        if (!self::historyReady()) {
            return Inertia::render('Trainings/SignupHistory', ['ready' => false, 'trainings' => [], 'single' => false]);
        }

        // One training (from the next-training card) or all of the last 60 days and ahead.
        $one = $request->filled(['date', 'session_type_id', 'start'])
            && preg_match('/^\d{4}-\d{2}-\d{2}$/', $request->query('date'))
            && preg_match('/^\d{2}:\d{2}$/', $request->query('start'));
        $from = Carbon::now(self::TZ)->subDays(60)->toDateString();
        $query = TrainingSignupEvent::with('member:id,name');
        if ($one) {
            $query->where('date', $request->query('date'))
                ->where('session_type_id', (int) $request->query('session_type_id'))
                ->where('start_time', self::dbTime($request->query('start')));
        } else {
            $query->where('date', '>=', $from);
        }
        $events = $query->orderByDesc('date')->orderByDesc('start_time')->orderBy('id')->get();
        $types = SessionType::whereIn('id', $events->pluck('session_type_id')->unique())->get()->keyBy('id');
        $cancelled = self::cancellationsReady()
            ? TrainingCancellation::where('date', '>=', $from)->get()->keyBy(fn ($c) => $c->date . '|' . $c->session_type_id . '|' . substr($c->start_time, 0, 5))
            : collect();
        $counts = TrainingSignup::where('date', '>=', $from)
            ->selectRaw('date, session_type_id, start_time, count(*) as n')->groupBy('date', 'session_type_id', 'start_time')->get()
            ->keyBy(fn ($r) => Carbon::parse($r->date)->toDateString() . '|' . $r->session_type_id . '|' . substr($r->start_time, 0, 5));

        $trainings = $events->groupBy(fn ($e) => Carbon::parse($e->date)->toDateString() . '|' . $e->session_type_id . '|' . substr($e->start_time, 0, 5))
            ->map(function ($list, $key) use ($types, $cancelled, $counts) {
                [$date, $typeId, $start] = explode('|', $key);
                $type = $types->get((int) $typeId);
                return [
                    'key' => $key,
                    'url' => self::historyUrl(['date' => $date, 'session_type_id' => (int) $typeId, 'start' => $start]),
                    'date' => $date,
                    'start' => $start,
                    'session_type' => $type ? ['name' => $type->name, 'color' => $type->color] : null,
                    'cancelled' => $cancelled->has($key),
                    'coming' => (int) ($counts->get($key)->n ?? 0),
                    'events' => $list->map(fn ($e) => [
                        'id' => $e->id,
                        'name' => $e->member->name ?? '?',
                        'action' => $e->action,
                        'at' => $e->created_at->copy()->setTimezone(self::TZ)->format('D j M, H:i'),
                    ])->values(),
                ];
            })->values();

        $next = $one ? null : self::nextOccurrence();

        return Inertia::render('Trainings/SignupHistory', [
            'ready' => true,
            'trainings' => $trainings,
            'single' => $one,
            'nextUrl' => $next ? self::historyUrl($next) : null,
        ]);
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
            abort(403, __('Only active members can sign up for trainings.'));
        }

        $next = self::nextOccurrence();
        if (!$next || $next['date'] !== $data['date'] || $next['session_type']['id'] !== (int) $data['session_type_id'] || $next['start'] !== $data['start']) {
            throw ValidationException::withMessages(['signup' => __('The next training has changed. Please refresh the page.')]);
        }
        if ($next['cancelled'] && $request->isMethod('post')) {
            throw ValidationException::withMessages(['signup' => __('This training is cancelled.')]);
        }

        return [$member, $next];
    }

    // ─── Cancelling one training (admins and trainers) ───────────────────────

    public function cancelOccurrence(Request $request)
    {
        abort_unless(self::cancellationsReady(), 404);
        $data = $request->validate([
            'date' => 'required|date_format:Y-m-d',
            'session_type_id' => 'required|integer',
            'start' => 'required|date_format:H:i',
            'reason' => 'nullable|string|max:200',
            'notify_all' => 'nullable|boolean',
        ]);
        $occurrence = $this->findOccurrence($data);
        $reason = Utf8Text::plain($data['reason'] ?? null) ?: null;

        // The table allows one cancellation per training, so when two trainers cancel it at the same
        // time (or one has an old page open), only the first is saved and only that one notifies.
        $added = TrainingCancellation::insertOrIgnore([
            'date' => $data['date'], 'session_type_id' => (int) $data['session_type_id'], 'start_time' => self::dbTime($data['start']),
            'reason' => $reason, 'cancelled_by' => $request->user()->id, 'created_at' => now(), 'updated_at' => now(),
        ]);
        if (!$added) {
            return back()->with('error', __('This training was already cancelled, so no new notification was sent.'));
        }

        $title = OneSignalPush::inEachLanguage(fn () => __('Training cancelled'));
        $message = OneSignalPush::inEachLanguage(fn () => self::pushWhen($occurrence) . ($reason ? ' – ' . $reason : ''));
        $this->notifyMembers($occurrence, $title, $message, (bool) ($data['notify_all'] ?? false));

        return back()->with('success', __('The training is cancelled.'));
    }

    public function restoreOccurrence(Request $request)
    {
        abort_unless(self::cancellationsReady(), 404);
        $data = $request->validate([
            'date' => 'required|date_format:Y-m-d',
            'session_type_id' => 'required|integer',
            'start' => 'required|date_format:H:i',
            'notify' => 'nullable|boolean',
            'notify_all' => 'nullable|boolean',
        ]);

        $removed = TrainingCancellation::where('date', $data['date'])
            ->where('session_type_id', (int) $data['session_type_id'])
            ->where('start_time', self::dbTime($data['start']))
            ->delete();

        // Tell members it's on after all (only if it was cancelled and is still ahead).
        if ($removed && ($data['notify'] ?? false)) {
            $occurrence = collect(self::occurrences(null, 56))->first(fn ($o) => $o['date'] === $data['date']
                && $o['session_type']['id'] === (int) $data['session_type_id'] && $o['start'] === $data['start']);
            if ($occurrence) {
                $title = OneSignalPush::inEachLanguage(fn () => __('Training is back on'));
                $message = OneSignalPush::inEachLanguage(fn () => self::pushWhen($occurrence) . ' – ' . __('the training is on after all.'));
                $this->notifyMembers($occurrence, $title, $message, (bool) ($data['notify_all'] ?? false));
            }
        }

        return back()->with('success', __('The training is back on.'));
    }

    // A training of the schedule in the next 8 weeks that hasn't ended yet.
    private function findOccurrence(array $data): array
    {
        foreach (self::occurrences(null, 56) as $o) {
            if ($o['date'] === $data['date'] && $o['session_type']['id'] === (int) $data['session_type_id'] && $o['start'] === $data['start']) {
                return $o;
            }
        }
        throw ValidationException::withMessages(['cancel' => __('This training is not in the schedule any more. Please refresh the page.')]);
    }

    // Push to the members who signed up, or to everyone who allowed notifications.
    private static function pushWhen(array $o): string
    {
        $date = Carbon::parse($o['date'], self::TZ);
        $day = app()->getLocale() === 'sr' ? $date->locale('sr_Latn')->translatedFormat('D j. M') : $date->format('D j M');
        return $day . ', ' . $o['start'];
    }

    private function notifyMembers(array $o, array $title, array $message, bool $everyone): void
    {
        if (!OneSignalPush::isConfigured()) return;
        $url = url('/next-training');

        try {
            $push = new OneSignalPush;
            if ($everyone) {
                $push->toEveryone($title, $message, $url);
                return;
            }
            $userIds = TrainingSignup::where('date', $o['date'])
                ->where('session_type_id', $o['session_type']['id'])
                ->where('start_time', self::dbTime($o['start']))
                ->join('members', 'members.id', '=', 'training_signups.member_id')
                ->whereNotNull('members.user_id')
                ->pluck('members.user_id')->all();
            if ($userIds) $push->toExternalIds($userIds, $title, $message, $url);
        } catch (\Throwable $e) {
            Log::warning('Training push failed', ['message' => $e->getMessage()]);
        }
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
            'upcoming' => self::occurrences(null, 28),
            'canCancel' => self::isStaff(auth()->user()) && self::cancellationsReady(),
            'uncovered' => $this->uncoveredDays(),
        ]);
    }

    public function storePeriod(Request $request)
    {
        SchedulePeriod::create($this->validatePeriod($request));
        return back()->with('success', __('Period added.'));
    }

    public function updatePeriod(Request $request, SchedulePeriod $period)
    {
        $period->update($this->validatePeriod($request, $period));
        return back()->with('success', __('Period saved.'));
    }

    public function destroyPeriod(SchedulePeriod $period)
    {
        $period->delete();
        return back()->with('success', __('Period deleted.'));
    }

    public function storeSlot(Request $request, SchedulePeriod $period)
    {
        $period->slots()->create($this->validateSlot($request, $period));
        return back()->with('success', __('Training added.'));
    }

    public function updateSlot(Request $request, ScheduleSlot $slot)
    {
        $slot->update($this->validateSlot($request, $slot->period, $slot));
        return back()->with('success', __('Training saved.'));
    }

    public function destroySlot(ScheduleSlot $slot)
    {
        $slot->delete();
        return back()->with('success', __('Training deleted.'));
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
                throw ValidationException::withMessages([$field => __('Not a valid day of the year.')]);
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
            throw ValidationException::withMessages(['start_time' => __('This day already has a training of this type starting at this time.')]);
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
