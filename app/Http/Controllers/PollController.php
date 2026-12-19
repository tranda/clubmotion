<?php

namespace App\Http\Controllers;

use App\Support\Utf8Text;
use App\Models\Member;
use App\Models\Poll;
use App\Models\PollOption;
use App\Models\User;
use App\Services\OneSignalPush;
use Carbon\Carbon;
use Illuminate\Database\QueryException;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Schema;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;

// Polls: admins ask, active members vote. Per poll the admin chooses anonymous or public
// (public: everyone sees who chose what) and one or several answers.
class PollController extends Controller
{
    private const TZ = 'Europe/Belgrade';

    public static function ready(): bool
    {
        static $ready = null;
        return $ready ??= Schema::hasTable('polls') && Schema::hasTable('poll_votes');
    }

    private static function isAdmin(): bool
    {
        return (int) auth()->user()?->role_id === 1;
    }

    private static function voter(?User $user): ?Member
    {
        $member = $user?->member;
        return $member && $member->is_active ? $member : null;
    }

    // Home page: open polls the member hasn't answered yet.
    public static function homeCard(?User $user): array
    {
        if (!self::ready() || !($member = self::voter($user))) return [];
        $voted = DB::table('poll_voters')->where('member_id', $member->id)->pluck('poll_id');
        return Poll::open()->whereNotIn('id', $voted)->orderByDesc('created_at')->limit(3)->get()
            ->map(fn (Poll $p) => [
                'id' => $p->id,
                'question' => $p->question,
                'closes_at' => $p->closes_at?->toIso8601String(),
            ])->all();
    }

    public function index(Request $request)
    {
        if (!self::ready()) {
            return Inertia::render('Polls/Index', ['polls' => [], 'canEdit' => false, 'notReady' => true]);
        }

        $member = self::voter($request->user());
        $voted = $member ? DB::table('poll_voters')->where('member_id', $member->id)->pluck('poll_id')->all() : [];
        $counts = DB::table('poll_voters')->select('poll_id', DB::raw('count(*) as n'))->groupBy('poll_id')->pluck('n', 'poll_id');

        $polls = Poll::orderByDesc('created_at')->get()
            ->map(fn (Poll $p) => [
                'id' => $p->id,
                'question' => $p->question,
                'anonymous' => $p->anonymous,
                'open' => $p->isOpen(),
                'closes_at' => $p->closes_at?->toIso8601String(),
                'closed_on' => ($p->closed_at ?? ($p->isOpen() ? null : $p->closes_at))?->toIso8601String(),
                'voters' => (int) ($counts[$p->id] ?? 0),
                'voted' => in_array($p->id, $voted),
            ])
            ->sortBy(fn ($p) => $p['open'] ? 0 : 1)->values();

        return Inertia::render('Polls/Index', [
            'polls' => $polls,
            'canEdit' => self::isAdmin(),
            'canVote' => (bool) $member,
        ]);
    }

    public function show(Request $request, Poll $poll)
    {
        $member = self::voter($request->user());
        $voted = $member && DB::table('poll_voters')->where('poll_id', $poll->id)->where('member_id', $member->id)->exists();
        $myChoices = $member && !$poll->anonymous
            ? DB::table('poll_votes')->where('poll_id', $poll->id)->where('member_id', $member->id)->pluck('poll_option_id')->all()
            : [];
        $open = $poll->isOpen();
        $showResults = self::isAdmin() || $voted || !$open;
        $voters = DB::table('poll_voters')->where('poll_id', $poll->id)->count();

        $names = [];
        if ($showResults && !$poll->anonymous) {
            DB::table('poll_votes')->join('members', 'members.id', '=', 'poll_votes.member_id')
                ->where('poll_votes.poll_id', $poll->id)->orderBy('members.name')
                ->get(['poll_votes.poll_option_id', 'members.name'])
                ->each(function ($row) use (&$names) { $names[$row->poll_option_id][] = $row->name; });
        }

        return Inertia::render('Polls/Show', [
            'poll' => [
                'id' => $poll->id,
                'question' => $poll->question,
                'description' => $poll->description,
                'anonymous' => $poll->anonymous,
                'multiple' => $poll->multiple,
                'open' => $open,
                'closes_at' => $poll->closes_at?->toIso8601String(),
                'closed_on' => ($poll->closed_at ?? ($open ? null : $poll->closes_at))?->toIso8601String(),
                'voters' => $voters,
                'options' => $poll->options->map(fn (PollOption $o) => [
                    'id' => $o->id,
                    'label' => $o->label,
                    'votes' => $showResults ? $o->votes_count : null,
                    'names' => $showResults && !$poll->anonymous ? ($names[$o->id] ?? []) : null,
                ]),
            ],
            'voted' => $voted,
            'myChoices' => $myChoices,
            'showResults' => $showResults,
            'canVote' => (bool) $member && $open && !($poll->anonymous && $voted),
            'isMember' => (bool) $member,
            'canEdit' => self::isAdmin(),
        ]);
    }

    public function vote(Request $request, Poll $poll)
    {
        $member = self::voter($request->user());
        abort_unless($member, 403, __('Only active members can vote.'));
        if (!$poll->isOpen()) {
            throw ValidationException::withMessages(['vote' => __('This poll is closed.')]);
        }

        $ids = array_values(array_unique(array_map('intval', (array) $request->input('options', []))));
        $valid = $poll->options()->pluck('id')->all();
        if (!$ids || array_diff($ids, $valid)) {
            throw ValidationException::withMessages(['vote' => __('Choose an answer.')]);
        }
        if (!$poll->multiple && count($ids) > 1) {
            throw ValidationException::withMessages(['vote' => __('Choose only one answer.')]);
        }

        try {
            DB::transaction(function () use ($poll, $member, $ids) {
                Poll::whereKey($poll->id)->lockForUpdate()->first();
                $already = DB::table('poll_voters')->where('poll_id', $poll->id)->where('member_id', $member->id)->exists();

                if ($poll->anonymous) {
                    if ($already) {
                        throw ValidationException::withMessages(['vote' => __('You have already voted. Anonymous votes can\'t be changed.')]);
                    }
                    DB::table('poll_voters')->insert(['poll_id' => $poll->id, 'member_id' => $member->id]);
                    PollOption::whereIn('id', $ids)->increment('votes_count');
                    return;
                }

                // Public: replace this member's earlier answers.
                $old = DB::table('poll_votes')->where('poll_id', $poll->id)->where('member_id', $member->id)->pluck('poll_option_id')->all();
                if ($old) {
                    PollOption::whereIn('id', $old)->where('votes_count', '>', 0)->decrement('votes_count');
                    DB::table('poll_votes')->where('poll_id', $poll->id)->where('member_id', $member->id)->delete();
                }
                DB::table('poll_votes')->insert(array_map(fn ($id) => [
                    'poll_id' => $poll->id, 'poll_option_id' => $id, 'member_id' => $member->id,
                ], $ids));
                PollOption::whereIn('id', $ids)->increment('votes_count');
                if (!$already) {
                    DB::table('poll_voters')->insert(['poll_id' => $poll->id, 'member_id' => $member->id]);
                }
            });
        } catch (QueryException $e) {
            // Two votes at the same moment: the unique index keeps only one.
            throw ValidationException::withMessages(['vote' => __('You have already voted.')]);
        }

        return back()->with('success', __('Thank you for voting.'));
    }

    // ─── Admin ───────────────────────────────────────────────────────────────

    public function create()
    {
        abort_unless(self::ready(), 404);
        return Inertia::render('Polls/Edit', ['poll' => null, 'hasVotes' => false, 'pushAvailable' => OneSignalPush::isConfigured()]);
    }

    public function edit(Poll $poll)
    {
        return Inertia::render('Polls/Edit', [
            'poll' => [
                'id' => $poll->id,
                'question' => $poll->question,
                'description' => $poll->description ?? '',
                'anonymous' => $poll->anonymous,
                'multiple' => $poll->multiple,
                'closes_at' => $poll->closes_at?->copy()->tz(self::TZ)->format('Y-m-d\TH:i') ?? '',
                'options' => $poll->options->map(fn ($o) => ['id' => $o->id, 'label' => $o->label])->values(),
            ],
            'hasVotes' => $this->hasVotes($poll),
            'pushAvailable' => false,
        ]);
    }

    public function store(Request $request)
    {
        abort_unless(self::ready(), 404);
        $data = $this->validatePoll($request, true);

        $poll = DB::transaction(function () use ($data) {
            $poll = Poll::create([
                'question' => $data['question'],
                'description' => $data['description'],
                'anonymous' => $data['anonymous'],
                'multiple' => $data['multiple'],
                'closes_at' => $data['closes_at'],
                'created_by' => auth()->id(),
            ]);
            foreach ($data['options'] as $i => $label) {
                PollOption::create(['poll_id' => $poll->id, 'label' => $label, 'sort_order' => $i + 1]);
            }
            return $poll;
        });

        if ($request->boolean('notify')) {
            try {
                (new OneSignalPush)->toEveryone(OneSignalPush::inEachLanguage(fn () => __('New poll')), $poll->question, url('/polls/' . $poll->id));
            } catch (\Throwable $e) {
                Log::warning('Poll push failed', ['poll' => $poll->id, 'message' => $e->getMessage()]);
            }
        }

        return redirect('/polls/' . $poll->id)->with('success', __('The poll is open for voting.'));
    }

    public function update(Request $request, Poll $poll)
    {
        $locked = $this->hasVotes($poll);
        $data = $this->validatePoll($request, !$locked);

        DB::transaction(function () use ($poll, $data, $locked) {
            $poll->update([
                'question' => $data['question'],
                'description' => $data['description'],
                'closes_at' => $data['closes_at'],
            ] + ($locked ? [] : ['anonymous' => $data['anonymous'], 'multiple' => $data['multiple']]));

            if (!$locked) {
                PollOption::where('poll_id', $poll->id)->delete();
                foreach ($data['options'] as $i => $label) {
                    PollOption::create(['poll_id' => $poll->id, 'label' => $label, 'sort_order' => $i + 1]);
                }
            }
        });

        return redirect('/polls/' . $poll->id)->with('success', __('Poll saved.'));
    }

    public function close(Poll $poll)
    {
        $poll->update(['closed_at' => now()]);
        return back()->with('success', __('The poll is closed.'));
    }

    public function reopen(Poll $poll)
    {
        $poll->update([
            'closed_at' => null,
            'closes_at' => $poll->closes_at && $poll->closes_at->isPast() ? null : $poll->closes_at,
        ]);
        return back()->with('success', __('The poll is open again.'));
    }

    public function destroy(Poll $poll)
    {
        $poll->delete(); // options, voters and votes go with it
        return redirect('/polls')->with('success', __('The poll was deleted.'));
    }

    // ─── Helpers ─────────────────────────────────────────────────────────────

    private function hasVotes(Poll $poll): bool
    {
        return DB::table('poll_voters')->where('poll_id', $poll->id)->exists();
    }

    private function validatePoll(Request $request, bool $withOptions): array
    {
        $rules = [
            'question' => 'required|string|max:300',
            'description' => 'nullable|string|max:2000',
            'closes_at' => 'nullable|date_format:Y-m-d\TH:i',
        ];
        if ($withOptions) {
            $rules += [
                'anonymous' => 'required|boolean',
                'multiple' => 'required|boolean',
                'options' => 'required|array|max:20',
                'options.*' => 'nullable|string|max:200',
            ];
        }
        $data = $request->validate($rules);

        $closes = null;
        if (!empty($data['closes_at'])) {
            $closes = Carbon::createFromFormat('Y-m-d\TH:i', $data['closes_at'], self::TZ)->utc();
            if ($closes->isPast()) {
                throw ValidationException::withMessages(['closes_at' => __('Pick a time in the future, or leave it empty.')]);
            }
        }

        $out = [
            'question' => Utf8Text::plain($data['question']) ?: 'Poll',
            'description' => Utf8Text::plain($data['description'] ?? null) ?: null,
            'closes_at' => $closes,
        ];

        if ($withOptions) {
            $options = array_values(array_filter(array_map(fn ($o) => (string) Utf8Text::plain((string) $o), $data['options']), fn ($o) => $o !== ''));
            if (count($options) < 2) {
                throw ValidationException::withMessages(['options' => __('Give at least two answers.')]);
            }
            if (count(array_unique(array_map('mb_strtolower', $options))) !== count($options)) {
                throw ValidationException::withMessages(['options' => __('Two answers are the same.')]);
            }
            $out += ['anonymous' => (bool) $data['anonymous'], 'multiple' => (bool) $data['multiple'], 'options' => $options];
        }

        return $out;
    }
}
