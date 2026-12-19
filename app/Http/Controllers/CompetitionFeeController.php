<?php

namespace App\Http\Controllers;

use App\Models\Competition;
use App\Models\CompetitionParticipant;
use App\Models\CompetitionRoom;
use App\Models\CompetitionRoomSnapshot;
use App\Models\CompetitionOrganizerPayment;
use App\Models\LedgerCategory;
use App\Support\LocaleFormat;
use Barryvdh\DomPDF\Facade\Pdf;
use App\Models\CompetitionPayment;
use App\Models\Member;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use PhpOffice\PhpSpreadsheet\Spreadsheet;
use PhpOffice\PhpSpreadsheet\Style\Fill;
use PhpOffice\PhpSpreadsheet\Writer\Xlsx;

/**
 * Competition fees: per-competition participant fees and instalment payments.
 * Kept separate from membership payments (own tables, own pages).
 */
class CompetitionFeeController extends Controller
{
    /**
     * Competition list for a year with summary cards
     */
    public function index(Request $request)
    {
        // Year of the competition, or 'all' for every year (default).
        $year = $request->input('year', 'all');
        $year = $year === 'all' ? 'all' : (int) $year;
        $status = $request->input('status', 'active'); // active (incl. planned) | closed | all

        $query = Competition::with(['participants' => function ($q) {
            $q->withPaymentTotals();
        }]);

        if ($year !== 'all') {
            $query->where(function ($q) use ($year) {
                $q->whereYear('start_date', $year)
                    ->orWhere(function ($q) use ($year) {
                        $q->whereNull('start_date')->whereYear('created_at', $year);
                    });
            });
        }

        if ($status === 'active') {
            $query->whereIn('status', ['planned', 'active']);
        } elseif ($status === 'closed') {
            $query->where('status', 'closed');
        }

        $competitions = $query->orderBy('start_date')->orderBy('name')->get();

        // Summary cards, per currency (EUR and RSD totals are never mixed).
        $summary = [];
        $rows = $competitions->map(function ($competition) use (&$summary) {
            $totals = Competition::totalsFor($competition->participants);
            $cur = $competition->currency;
            $summary[$cur] = $summary[$cur] ?? ['currency' => $cur, 'expected' => 0, 'collected' => 0, 'remaining' => 0];
            foreach (['expected', 'collected', 'remaining'] as $k) {
                $summary[$cur][$k] = round($summary[$cur][$k] + $totals[$k], 2);
            }

            return $this->competitionArray($competition) + ['totals' => $totals];
        });

        $yearsInDb = Competition::selectRaw('DISTINCT YEAR(COALESCE(start_date, created_at)) as y')
            ->pluck('y')
            ->map(fn ($y) => (int) $y)
            ->push((int) date('Y'))
            ->when($year !== 'all', fn ($c) => $c->push($year))
            ->unique()
            ->sortDesc()
            ->values();

        return Inertia::render('Payments/CompetitionFees', [
            'year' => $year,
            'status' => $status,
            'availableYears' => $yearsInDb,
            'competitions' => $rows,
            'summary' => array_values($summary),
            'counts' => [
                'competitions' => $competitions->count(),
                'participants' => $rows->sum(fn ($r) => $r['totals']['participants']),
            ],
            'currencies' => Competition::CURRENCIES,
        ]);
    }

    public function store(Request $request)
    {
        $competition = Competition::create($this->validateCompetition($request) + [
            'created_by' => auth()->id(),
        ]);

        return redirect("/payments/competition-fees/{$competition->id}")
            ->with('success', __('Competition created'));
    }

    public function update(Request $request, Competition $competition)
    {
        // Changing default_fee does not touch existing participants' fees.
        $competition->update($this->validateCompetition($request));

        return back()->with('success', __('Competition updated'));
    }

    public function destroy(Competition $competition)
    {
        if ($competition->payments()->exists()) {
            return back()->with('error', __('This competition has payments and cannot be deleted. Close it instead.'));
        }

        DB::transaction(function () use ($competition) {
            $competition->participants()->delete();
            $competition->delete();
        });

        return redirect('/payments/competition-fees')->with('success', __('Competition deleted'));
    }

    /**
     * Competition details: participants with calculated amounts and payments
     */
    public function show(Competition $competition)
    {
        $participants = $competition->participants()
            ->withPaymentTotals()
            ->with(['member:id,name,membership_number,email', 'payments'])
            ->get()
            ->sortBy(fn ($p) => mb_strtolower($p->member->name ?? ''))
            ->values();

        $participantMemberIds = $participants->pluck('member_id')->all();

        // Members that can still be added (registered by the competition).
        $refDate = ($competition->start_date ?? now())->format('Y-m-d');
        $members = Member::select('id', 'name', 'membership_number', 'is_active')
            ->whereNotIn('id', $participantMemberIds)
            ->where(function ($q) use ($refDate) {
                $q->whereNull('registration_date')->orWhere('registration_date', '<=', $refDate);
            })
            ->orderBy('name')
            ->get();

        return Inertia::render('Payments/CompetitionDetails', [
            'competition' => $this->competitionArray($competition),
            'totals' => Competition::totalsFor($participants),
            'roomPlan' => $competition->roomPlan($participants),
            'rooms' => $this->roomsArray($competition),
            'roomSnapshots' => $this->snapshotsArray($competition),
            'accommodation' => $competition->accommodationCosts($participants, $competition->rooms()->get()),
            'participants' => $participants->map(function ($p) use ($competition) {
                return $p->toSummaryArray() + $this->bedsInfo($competition, $p) + [
                    'payments' => $p->payments->map(fn ($pay) => [
                        'id' => $pay->id,
                        'amount' => (float) $pay->amount,
                        'paid_at' => $pay->paid_at->format('Y-m-d'),
                        'currency' => $pay->currency,
                        'currency_amount' => $pay->currency_amount !== null ? (float) $pay->currency_amount : null,
                        'payment_method' => $pay->payment_method,
                        'note' => $pay->note,
                        'paid_by' => $pay->paid_by,
                        'paid_by_member_id' => $pay->paid_by_member_id ?? null,
                        'party_slot' => $pay->party_slot,
                        'post_to_ledger' => $pay->post_to_ledger !== false,
                        'in_ledger' => (bool) $pay->ledger_entry_id,
                    ])->values(),
                ];
            })->values(),
            // False until the migration for names / "paid by" has run.
            'namesEnabled' => CompetitionParticipant::hasExtraNames(),
            // For "Paid by": all club members, active first.
            'clubMembers' => Member::select('id', 'name', 'membership_number', 'is_active')
                ->orderByDesc('is_active')->orderBy('name')->get(),
            'availableMembers' => $members,
            'currencies' => Competition::CURRENCIES,
            'paymentMethods' => CompetitionPayment::METHODS,
            'organizerPayments' => $this->organizerPaymentsArray($competition),
            'ledgerExpenseCategories' => LedgerCategory::where('is_active', true)
                ->whereIn('kind', ['expense', 'both'])
                ->orderBy('sort_order')->orderBy('name')
                ->get(['id', 'name']),
        ]);
    }

    public function addParticipants(Request $request, Competition $competition)
    {
        $request->validate([
            'member_ids' => 'required|array|min:1',
            'member_ids.*' => 'integer|exists:members,id',
            'role' => ['nullable', Rule::in(CompetitionParticipant::ROLES)],
            'use_default_fee' => 'boolean',
            'fee_amount' => 'nullable|required_if:use_default_fee,false|numeric|min:0',
        ]);

        $fee = $request->boolean('use_default_fee', true)
            ? (float) ($competition->default_fee ?? 0)
            : (float) $request->input('fee_amount');

        $existing = $competition->participants()->pluck('member_id')->all();
        $added = 0;
        foreach (array_unique($request->input('member_ids')) as $memberId) {
            if (in_array((int) $memberId, $existing, true)) {
                continue; // no duplicates
            }
            $competition->participants()->create([
                'member_id' => $memberId,
                'role' => $request->input('role', 'athlete'),
                'fee_amount' => $fee,
                'status' => 'active',
            ]);
            $added++;
        }

        return back()->with('success', trans_choice('Added :count participant|Added :count participants', $added));
    }

    public function updateRooms(Request $request, Competition $competition)
    {
        $this->authorizeRoomEditor($competition);

        $request->validate([
            'room_types' => 'nullable|array',
            'room_types.*' => ['integer', Rule::in(Competition::ROOM_SIZES)],
        ]);

        $selected = array_map('intval', $request->input('room_types', []));
        $counts = [];
        foreach (Competition::ROOM_SIZES as $size) {
            $counts[$size] = in_array($size, $selected, true) ? 1 : 0;
        }
        $competition->update(['room_counts' => $counts]);

        return back()->with('success', __('Rooms updated'));
    }

    // ─── Room planner ────────────────────────────────────────────────────────
    // Admins/superusers, plus participants marked "can edit room planner".

    /**
     * Room planner page, for room editors who can't open the staff page.
     * Fees, payments and notes are included read-only for trip planning.
     */
    public function roomPlanner(Competition $competition)
    {
        $this->authorizeRoomEditor($competition);

        $participants = $competition->participants()
            ->withPaymentTotals()
            ->with(['member:id,name,membership_number', 'payments'])
            ->get()
            ->sortBy(fn ($p) => mb_strtolower($p->member->name ?? ''))
            ->values();

        return Inertia::render('Payments/RoomPlanner', [
            'totals' => Competition::totalsFor($participants),
            'competition' => $this->competitionArray($competition),
            'rooms' => $this->roomsArray($competition),
            'roomSnapshots' => $this->snapshotsArray($competition),
            'accommodation' => $competition->accommodationCosts($participants, $competition->rooms()->get()),
            'roomPlan' => $competition->roomPlan($participants),
            'participants' => $participants->map(fn ($p) => $p->toSummaryArray() + $this->bedsInfo($competition, $p) + [
                'payments' => $p->payments->map(fn ($pay) => [
                    'id' => $pay->id,
                    'amount' => (float) $pay->amount,
                    'paid_at' => $pay->paid_at->format('Y-m-d'),
                    'currency' => $pay->currency,
                    'currency_amount' => $pay->currency_amount !== null ? (float) $pay->currency_amount : null,
                    'payment_method' => $pay->payment_method,
                    'note' => $pay->note,
                    'paid_by' => $pay->paid_by,
                ])->values(),
            ])->values(),
        ]);
    }

    public function storeRoom(Request $request, Competition $competition)
    {
        $this->authorizeRoomEditor($competition);

        $data = $request->validate(['beds' => ['required', 'integer', Rule::in(Competition::ROOM_SIZES)]]);

        $competition->rooms()->create([
            'number' => (int) $competition->rooms()->reorder()->max('number') + 1,
            'beds' => $data['beds'],
        ]);

        return back();
    }

    /**
     * Add rooms so each size has at least as many as the plan needs.
     */
    public function generateRooms(Competition $competition)
    {
        $this->authorizeRoomEditor($competition);

        $participants = $competition->participants()->get();
        $plan = $competition->roomPlan($participants);
        $existing = $competition->rooms()->get()->countBy('beds');
        $number = (int) $competition->rooms()->reorder()->max('number');
        $added = 0;

        foreach ($plan['sizes'] as $size) {
            $missing = $size['needed'] - ($existing[$size['beds']] ?? 0);
            for ($i = 0; $i < $missing; $i++) {
                $competition->rooms()->create(['number' => ++$number, 'beds' => $size['beds']]);
                $added++;
            }
        }

        return back()->with('success', $added ? trans_choice('Added :count room from the plan|Added :count rooms from the plan', $added) : __('Rooms already match the plan'));
    }

    public function updateRoomsVisibility(Request $request, Competition $competition)
    {
        $this->authorizeRoomEditor($competition);

        $data = $request->validate(['visible' => 'required|boolean']);
        $competition->update(['rooms_visible' => $data['visible']]);

        return back()->with('success', $data['visible'] ? __('Room plan is now visible to members') : __('Room plan is hidden from members'));
    }

    /**
     * Default check-in/check-out for every participant without their own dates.
     */
    public function updateRoomDates(Request $request, Competition $competition)
    {
        $this->authorizeRoomEditor($competition);

        $competition->update($request->validate([
            'rooms_check_in' => 'nullable|date',
            'rooms_check_out' => 'nullable|date|after_or_equal:rooms_check_in',
        ]));

        return back();
    }

    /**
     * A participant's own stay dates (null = use the competition default).
     */
    public function updateStay(Request $request, CompetitionParticipant $participant)
    {
        $this->authorizeRoomEditor($participant->competition);

        $data = $request->validate([
            'check_in' => 'nullable|date',
            'check_out' => 'nullable|date',
        ]);
        $defaults = $participant->competition->defaultRoomDates();
        foreach (['check_in', 'check_out'] as $field) {
            $value = $data[$field] ?? null;
            $data[$field] = $value && $value !== $defaults[$field] ? $value : null;
        }
        $participant->update($data);

        return back();
    }

    /**
     * Set the same stay dates for everyone in a room. Dates equal to the
     * competition default are stored as null so they follow the default.
     */
    public function updateRoomStay(Request $request, CompetitionRoom $room)
    {
        $competition = $room->competition;
        $this->authorizeRoomEditor($competition);

        $data = $request->validate([
            'check_in' => 'nullable|date',
            'check_out' => 'nullable|date',
        ]);
        $defaults = $competition->defaultRoomDates();
        $values = [];
        foreach (['check_in', 'check_out'] as $field) {
            $value = $data[$field] ?? null;
            $values[$field] = $value && $value !== $defaults[$field] ? $value : null;
        }

        $room->participants()->where('status', '!=', 'cancelled')->update($values);

        return back();
    }

    /**
     * Room plan as a PDF to send to participants: rooms with dates, list
     * prices and occupants (no personal amounts, fees or notes).
     */
    public function roomPlanPdf(Competition $competition)
    {
        $this->authorizeRoomEditor($competition);

        $participants = $competition->participants()->with('member:id,name')->where('status', '!=', 'cancelled')->get();
        $rooms = $competition->rooms()->get();
        $defaults = $competition->defaultRoomDates();
        $settings = $competition->accommodationSettings();
        $prices = $settings['prices'];
        $labels = [1 => __('Single'), 2 => __('Double'), 3 => __('Triple'), 4 => __('Quad (4 beds)'), 5 => __('5 beds')];
        // Price table for the room types used (or offered), with a price set.
        $types = $rooms->pluck('beds')->merge($competition->roomTypes())->unique()->sort();
        $priceRows = $types->filter(fn ($b) => ($prices[$b] ?? null) !== null)
            ->map(fn ($b) => ['beds' => $b, 'label' => $labels[$b] ?? "{$b} beds", 'price' => $prices[$b]])->values();
        $dmy = fn ($d) => $d ? date('d.m.Y', strtotime($d)) : '';
        $units = $this->roomUnits($competition, $participants);
        $costs = $competition->accommodationCosts($participants, $rooms);
        $unitCosts = (array) $costs['units'];
        $roomCosts = (array) $costs['rooms'];

        $roomInfo = [];
        foreach ($rooms as $room) {
            $inRoom = $units->where('room_id', $room->id)->sortBy(fn ($u) => mb_strtolower($u['label']));
            $range = Competition::stayRange($inRoom->pluck('participant')->unique('id'), $defaults);
            $roomInfo[$room->id] = [
                'occupants' => $inRoom->map(fn ($u) => [
                    'name' => $u['label'],
                    'extras' => $u['extras'],
                    'cost' => $unitCosts[$u['key']] ?? null,
                ])->values(),
                'total' => $roomCosts[$room->id]['total'] ?? null,
                'stay' => $range['check_in'] && $range['check_out']
                    ? $dmy($range['check_in']) . ' – ' . $dmy($range['check_out']) . ($range['nights'] !== null ? ' · ' . trans_choice(':count night|:count nights', $range['nights']) : '')
                    : null,
                'price' => $prices[$room->beds] ?? null,
            ];
        }

        $notInRoom = $units->filter(fn ($u) => !$rooms->contains('id', $u['room_id']))
            ->map(fn ($u) => $u['label'])->sort()->values();
        $peopleCount = $participants->sum(fn ($p) => 1 + (int) $p->extra_athletes + (int) $p->extra_supporters + (int) $p->extra_children);
        $bySize = $rooms->groupBy('beds')->sortKeys()->map(fn ($g, $beds) => $g->count() . '× ' . __(':beds-bed', ['beds' => $beds]))->implode(', ');

        $slug = trim(preg_replace('/[^a-z0-9]+/', '-', strtolower(\Illuminate\Support\Str::ascii($competition->name))), '-');

        return Pdf::loadView('reports.room_plan', [
            'competition' => $competition,
            'dateRange' => $this->dateRange($competition),
            'defaults' => $defaults,
            'rooms' => $rooms,
            'roomInfo' => $roomInfo,
            'notInRoom' => $notInRoom,
            'peopleCount' => $peopleCount,
            'bySize' => $bySize,
            'priceRows' => $priceRows,
            'supporterDiscount' => $settings['supporter_discount'],
            // "Babies 0–1: free, no bed · Children 2–6: adult price · …"
            'childNote' => collect($settings['child_bands'])->values()->map(function ($b, $i) use ($settings, $competition) {
                $from = $i === 0 ? 0 : $settings['child_bands'][$i - 1]['max_age'] + 1;
                $price = $b['price'] === null ? __('adult price') : ((float) $b['price'] == 0 ? __('free') : LocaleFormat::amount($b['price']) . ' ' . $competition->currency);
                return "{$b['label']} {$from}–{$b['max_age']}: {$price}" . ($b['takes_bed'] ? '' : ', ' . __('no bed'));
            })->implode(' · '),
            'packageNights' => $defaults['check_in'] && $defaults['check_out']
                ? (int) round((strtotime($defaults['check_out']) - strtotime($defaults['check_in'])) / 86400)
                : null,
        ])->setPaper('a4', 'portrait')->download("room-plan_{$slug}.pdf");
    }

    // ─── Payments to the organizer ───────────────────────────────────────────

    public function storeOrganizerPayment(Request $request, Competition $competition)
    {
        $competition->organizerPayments()->create($this->validateOrganizerPayment($request, $competition) + [
            'created_by' => auth()->id(),
        ]);

        return back()->with('success', __('Payment to organizer recorded'));
    }

    public function updateOrganizerPayment(Request $request, CompetitionOrganizerPayment $payment)
    {
        $payment->update($this->validateOrganizerPayment($request, $payment->competition));

        return back()->with('success', __('Payment to organizer updated'));
    }

    public function destroyOrganizerPayment(CompetitionOrganizerPayment $payment)
    {
        $payment->delete();

        return back()->with('success', __('Payment to organizer deleted'));
    }

    private function validateOrganizerPayment(Request $request, Competition $competition)
    {
        return $this->withPaymentCurrency($request, $competition, [
            'amount' => 'required|numeric|gt:0',
            'paid_at' => 'required|date',
            'payment_method' => ['required', Rule::in(CompetitionOrganizerPayment::METHODS)],
            'description' => 'nullable|string|max:255',
            'note' => 'nullable|string|max:1000',
            'ledger_category_id' => 'nullable|integer|exists:ledger_categories,id',
            'post_to_ledger' => 'boolean',
        ]);
    }

    /**
     * Validate a payment with its currency. `amount` is always in the
     * competition's currency; when paid in another currency, `currency` and
     * `currency_amount` (required) hold what was actually paid.
     */
    private function withPaymentCurrency(Request $request, Competition $competition, array $rules)
    {
        $data = $request->validate($rules + [
            'currency' => ['nullable', Rule::in(Competition::CURRENCIES)],
            'currency_amount' => 'nullable|numeric|gt:0',
        ]);

        if (empty($data['currency']) || $data['currency'] === $competition->currency) {
            $data['currency'] = null;
            $data['currency_amount'] = null;
        } elseif (empty($data['currency_amount'])) {
            throw \Illuminate\Validation\ValidationException::withMessages([
                'currency_amount' => __('Enter the amount paid in :currency.', ['currency' => $data['currency']]),
            ]);
        }

        return $data;
    }

    private function organizerPaymentsArray(Competition $competition)
    {
        // Until /migrate has run, the page still works without this list.
        if (!\Illuminate\Support\Facades\Schema::hasTable('competition_organizer_payments')) {
            return [];
        }

        $categories = LedgerCategory::pluck('name', 'id');

        return $competition->organizerPayments()->get()->map(fn ($pay) => [
            'id' => $pay->id,
            'amount' => (float) $pay->amount,
            'paid_at' => $pay->paid_at->format('Y-m-d'),
            'currency' => $pay->currency,
            'currency_amount' => $pay->currency_amount !== null ? (float) $pay->currency_amount : null,
            'payment_method' => $pay->payment_method,
            'description' => $pay->description,
            'note' => $pay->note,
            'ledger_category_id' => $pay->ledger_category_id,
            'ledger_category' => $categories[$pay->ledger_category_id] ?? null,
            'post_to_ledger' => $pay->post_to_ledger !== false,
            'in_ledger' => (bool) $pay->ledger_entry_id,
        ])->values()->all();
    }

    // ─── Accommodation pricing ───────────────────────────────────────────────

    public function updateAccommodation(Request $request, Competition $competition)
    {
        $this->authorizeRoomEditor($competition);

        $rules = [
            'supporter_discount' => 'nullable|numeric|min:0',
            'charge_empty_beds' => 'boolean',
        ];
        foreach (Competition::ROOM_SIZES as $size) {
            $rules["prices.{$size}"] = 'nullable|numeric|min:0';
        }
        $rules += [
            'child_bands' => 'nullable|array|max:5',
            'child_bands.*.label' => 'required|string|max:30',
            'child_bands.*.max_age' => 'required|integer|min:0|max:25',
            'child_bands.*.price' => 'nullable|numeric|min:0',
            'child_bands.*.takes_bed' => 'boolean',
        ];
        $request->validate($rules);

        $prices = [];
        foreach (Competition::ROOM_SIZES as $size) {
            $v = $request->input("prices.{$size}");
            $prices[$size] = $v === null || $v === '' ? null : round((float) $v, 2);
        }
        $competition->update(['accommodation' => [
            'prices' => $prices,
            'supporter_discount' => round((float) $request->input('supporter_discount', 0), 2),
            'charge_empty_beds' => $request->boolean('charge_empty_beds', true),
            'child_bands' => collect($request->input('child_bands', Competition::DEFAULT_CHILD_BANDS))
                ->map(fn ($b) => [
                    'label' => trim($b['label'] ?? ''),
                    'max_age' => (int) ($b['max_age'] ?? 0),
                    'price' => ($b['price'] ?? '') === '' || ($b['price'] ?? null) === null ? null : round((float) $b['price'], 2),
                    'takes_bed' => filter_var($b['takes_bed'] ?? true, FILTER_VALIDATE_BOOLEAN),
                ])->sortBy('max_age')->values()->all(),
        ]]);

        return back()->with('success', __('Accommodation prices saved'));
    }

    /**
     * Put the calculated accommodation into participants' fees.
     * mode "replace" (default): fee = accommodation (the existing fee, e.g. a
     * deposit, is included in it). mode "add": fee = fee − accommodation applied
     * before + new accommodation, so re-applying never double-counts.
     */
    public function applyAccommodation(Request $request, Competition $competition)
    {
        $data = $request->validate([
            'participant_ids' => 'required|array',
            'participant_ids.*' => 'integer',
            'mode' => 'nullable|in:replace,add',
        ]);
        $replace = ($data['mode'] ?? 'replace') === 'replace';

        $participants = $competition->participants()->get();
        $costs = $competition->accommodationCosts($participants, $competition->rooms()->get());
        $amounts = (array) $costs['participants'];
        $updated = 0;

        DB::transaction(function () use ($participants, $data, $amounts, $replace, &$updated) {
            foreach ($participants->whereIn('id', $data['participant_ids']) as $p) {
                $new = (float) ($amounts[$p->id] ?? 0);
                $old = (float) $p->accommodation_applied;
                $fee = $replace ? $new : max(0, (float) $p->fee_amount - $old + $new);
                if (round($fee - (float) $p->fee_amount, 2) == 0 && round($new - $old, 2) == 0) {
                    continue;
                }
                $p->update([
                    'fee_amount' => round($fee, 2),
                    'accommodation_applied' => $new,
                ]);
                $updated++;
            }
        });

        return back()->with('success', trans_choice('Fees updated for :count participant|Fees updated for :count participants', $updated));
    }

    // ─── Room plan snapshots ─────────────────────────────────────────────────

    public function storeSnapshot(Request $request, Competition $competition)
    {
        $this->authorizeRoomEditor($competition);
        $data = $request->validate(['name' => 'nullable|string|max:100']);

        $rooms = $competition->rooms()->get();
        $competition->roomSnapshots()->create([
            'name' => trim($data['name'] ?? '') ?: __('Snapshot :time', ['time' => now()->format('d.m.Y H:i')]),
            'data' => [
                'room_counts' => $competition->room_counts,
                'rooms_check_in' => $competition->rooms_check_in?->format('Y-m-d'),
                'rooms_check_out' => $competition->rooms_check_out?->format('Y-m-d'),
                'rooms' => $rooms->map(fn ($r) => ['number' => $r->number, 'name' => $r->name, 'beds' => $r->beds])->values()->all(),
                'participants' => $competition->participants()->get()->map(fn ($p) => [
                    'id' => $p->id,
                    'room_number' => optional($rooms->firstWhere('id', $p->competition_room_id))->number,
                    // Separated additional people: slot => room number (null = not in a room).
                    'split' => collect((array) ($p->split_extras ?? []))
                        ->map(fn ($roomId) => $roomId ? optional($rooms->firstWhere('id', (int) $roomId))->number : null)
                        ->all(),
                    'check_in' => $p->check_in?->format('Y-m-d'),
                    'check_out' => $p->check_out?->format('Y-m-d'),
                ])->values()->all(),
            ],
            'created_by' => auth()->id(),
        ]);

        return back()->with('success', __('Snapshot saved'));
    }

    /**
     * Replace the current room plan with a snapshot. Participants added since
     * the snapshot end up unassigned on the default dates; removed ones are skipped.
     */
    public function restoreSnapshot(CompetitionRoomSnapshot $snapshot)
    {
        $competition = $snapshot->competition;
        $this->authorizeRoomEditor($competition);
        $data = $snapshot->data ?? [];

        DB::transaction(function () use ($competition, $data) {
            $competition->update([
                'room_counts' => $data['room_counts'] ?? $competition->room_counts,
                'rooms_check_in' => $data['rooms_check_in'] ?? null,
                'rooms_check_out' => $data['rooms_check_out'] ?? null,
            ]);

            // Deleting rooms unassigns everyone (FK nullOnDelete).
            $competition->rooms()->delete();
            $roomIds = [];
            foreach ($data['rooms'] ?? [] as $room) {
                $roomIds[$room['number']] = $competition->rooms()->create([
                    'number' => $room['number'],
                    'name' => $room['name'] ?? null,
                    'beds' => $room['beds'],
                ])->id;
            }

            $saved = collect($data['participants'] ?? [])->keyBy('id');
            foreach ($competition->participants()->get() as $p) {
                $snap = $saved->get($p->id);
                $split = collect($snap['split'] ?? [])
                    ->map(fn ($number) => $number !== null ? ($roomIds[$number] ?? null) : null)
                    ->all();
                $p->update([
                    'competition_room_id' => $snap && $snap['room_number'] !== null ? ($roomIds[$snap['room_number']] ?? null) : null,
                    'split_extras' => $split ?: null,
                    'check_in' => $snap['check_in'] ?? null,
                    'check_out' => $snap['check_out'] ?? null,
                ]);
            }
        });

        return back()->with('success', __('Restored ":name"', ['name' => $snapshot->name]));
    }

    public function destroySnapshot(CompetitionRoomSnapshot $snapshot)
    {
        $this->authorizeRoomEditor($snapshot->competition);
        $snapshot->delete();

        return back()->with('success', __('Snapshot deleted'));
    }

    public function updateRoom(Request $request, CompetitionRoom $room)
    {
        $this->authorizeRoomEditor($room->competition);

        $room->update($request->validate([
            'beds' => ['sometimes', 'required', 'integer', Rule::in(Competition::ROOM_SIZES)],
            'name' => 'sometimes|nullable|string|max:50',
        ]));

        return back();
    }

    public function destroyRoom(CompetitionRoom $room)
    {
        // Separated people in this room become "not in a room".
        foreach ($room->competition->participants()->whereNotNull('split_extras')->get() as $p) {
            $split = (array) $p->split_extras;
            $changed = false;
            foreach ($split as $slot => $roomId) {
                if ((int) $roomId === (int) $room->id) {
                    $split[$slot] = null;
                    $changed = true;
                }
            }
            if ($changed) {
                $p->update(['split_extras' => $split]);
            }
        }

        $this->authorizeRoomEditor($room->competition);

        // Occupants become unassigned (FK nullOnDelete).
        $room->delete();

        return back();
    }

    /**
     * Separate one of a participant's additional people (e.g. "supporter:1")
     * to place them in their own room, move them, or put them back with the
     * participant (separate = false).
     */
    public function splitExtra(Request $request, CompetitionParticipant $participant)
    {
        $this->authorizeRoomEditor($participant->competition);

        $data = $request->validate([
            'slot' => ['required', 'regex:/^(athlete|supporter|child):[1-9][0-9]?$/'],
            'separate' => 'required|boolean',
            'room_id' => 'nullable|integer|exists:competition_rooms,id',
        ]);
        $roomId = $data['room_id'] ?? null;
        if ($roomId && (int) CompetitionRoom::where('id', $roomId)->value('competition_id') !== (int) $participant->competition_id) {
            abort(422, __('Room belongs to another competition'));
        }

        $split = (array) ($participant->split_extras ?? []);
        if ($data['separate']) {
            $split[$data['slot']] = $roomId ? (int) $roomId : null;
        } else {
            unset($split[$data['slot']]);
        }
        $participant->update(['split_extras' => $split ?: null]);

        return back();
    }

    public function assignRoom(Request $request, CompetitionParticipant $participant)
    {
        $this->authorizeRoomEditor($participant->competition);

        $data = $request->validate(['room_id' => 'nullable|integer|exists:competition_rooms,id']);
        $roomId = $data['room_id'] ?? null;

        if ($roomId && (int) CompetitionRoom::where('id', $roomId)->value('competition_id') !== (int) $participant->competition_id) {
            abort(422, __('Room belongs to another competition'));
        }

        $participant->update(['competition_room_id' => $roomId]);

        return back();
    }

    public function updateParticipant(Request $request, CompetitionParticipant $participant)
    {
        $data = $request->validate([
            'role' => ['required', Rule::in(CompetitionParticipant::ROLES)],
            'fee_amount' => 'required|numeric|min:0',
            'status' => ['required', Rule::in(CompetitionParticipant::STATUSES)],
            'extra_athletes' => 'nullable|integer|min:0|max:99',
            'extra_supporters' => 'nullable|integer|min:0|max:99',
            'extra_children' => 'nullable|integer|min:0|max:99',
            'children_dobs' => 'sometimes|nullable|array|max:99',
            'children_dobs.*' => 'nullable|date|before_or_equal:today',
            'extra_names' => 'sometimes|nullable|array',
            'extra_names.*' => 'nullable|array|max:99',
            'extra_names.*.*' => 'nullable|string|max:60',
            'preferred_room' => ['nullable', 'integer', Rule::in(Competition::ROOM_SIZES)],
            'notes' => 'nullable|string|max:1000',
            'can_edit_rooms' => 'sometimes|boolean',
            'check_in' => 'sometimes|nullable|date',
            'check_out' => 'sometimes|nullable|date',
        ]);
        foreach (['extra_athletes', 'extra_supporters', 'extra_children'] as $field) {
            $data[$field] = (int) ($data[$field] ?? 0);
        }
        // Children are entered as a list of birth dates; the count follows it.
        if ($request->has('children_dobs')) {
            $data['children_dobs'] = array_values(array_map(fn ($d) => $d ?: null, (array) ($data['children_dobs'] ?? [])));
            $data['extra_children'] = count($data['children_dobs']);
        }
        // Names of additional people, trimmed to each type's count.
        if (array_key_exists('extra_names', $data)) {
            if (CompetitionParticipant::hasExtraNames()) {
                $counts = ['athlete' => $data['extra_athletes'], 'supporter' => $data['extra_supporters'], 'child' => $data['extra_children'] ?? (int) $participant->extra_children];
                $names = [];
                foreach ($counts as $type => $n) {
                    $list = array_values((array) ($data['extra_names'][$type] ?? []));
                    $names[$type] = array_map(fn ($i) => trim((string) ($list[$i] ?? '')), $n > 0 ? range(0, $n - 1) : []);
                }
                $data['extra_names'] = $names;
            } else {
                unset($data['extra_names']);
            }
        }

        $participant->update($data);

        return back()->with('success', __('Participant updated'));
    }

    /**
     * Remove a participant: deleted if they have no payments, otherwise
     * marked cancelled so the payment history is kept.
     */
    public function destroyParticipant(CompetitionParticipant $participant)
    {
        if ($participant->payments()->exists()) {
            $participant->update(['status' => 'cancelled']);
            return back()->with('success', __('Participant has payments, so it was marked Cancelled instead of removed'));
        }

        $participant->delete();

        return back()->with('success', __('Participant removed'));
    }

    public function storePayment(Request $request, CompetitionParticipant $participant)
    {
        $participant->payments()->create($this->validatePayment($request, $participant->competition) + [
            'created_by' => auth()->id(),
        ]);

        return back()->with('success', __('Payment added'));
    }

    public function updatePayment(Request $request, CompetitionPayment $payment)
    {
        $payment->update($this->validatePayment($request, $payment->participant->competition));

        return back()->with('success', __('Payment updated'));
    }

    public function destroyPayment(CompetitionPayment $payment)
    {
        $payment->delete();

        return back()->with('success', __('Payment deleted'));
    }

    /**
     * Download payment status for one competition (XLSX or CSV)
     */
    public function export(Request $request, Competition $competition)
    {
        $format = $request->input('format', 'xlsx') === 'csv' ? 'csv' : 'xlsx';

        $participants = $competition->participants()
            ->withPaymentTotals()
            ->with(['member:id,name', 'payments'])
            ->get()
            ->sortBy(fn ($p) => mb_strtolower($p->member->name ?? ''))
            ->values();

        $cur = $competition->currency;
        $rooms = $competition->rooms()->get();
        // Room title as shown in the app: its name (e.g. "205"), else its number.
        $roomTitle = fn ($room) => $room ? ($room->name ?: $room->number) : '';
        $defaults = $competition->defaultRoomDates();
        $dmy = fn ($d) => $d ? date('d.m.Y', strtotime($d)) : '';
        $statusRows = $participants->map(fn ($p) => [
            $p->member->name ?? '?',
            $p->role === 'supporter' ? __('Supporter') : __('Athlete'),
            $roomTitle($rooms->firstWhere('id', $p->competition_room_id)),
            $dmy($p->stay($defaults)['check_in']),
            $dmy($p->stay($defaults)['check_out']),
            (float) $p->fee_amount,
            $p->paid_amount,
            $p->remaining_amount,
            $p->payment_status === 'no_fee' ? __('No fee yet') : __(ucfirst($p->payment_status)),
            $p->last_payment_at ? date('d.m.Y', strtotime($p->last_payment_at)) : '',
        ])->all();
        $statusHeader = [__('Member'), __('Role'), __('Room'), __('Check-in'), __('Check-out'), __('Fee') . " ({$cur})", __('Paid') . " ({$cur})", __('Remaining') . " ({$cur})", __('Status'), __('Last payment')];

        $slug = trim(preg_replace('/[^a-z0-9]+/', '-', strtolower(\Illuminate\Support\Str::ascii($competition->name))), '-');
        $filename = "competition-fees_{$slug}.{$format}";

        if ($format === 'csv') {
            return response()->streamDownload(function () use ($statusHeader, $statusRows) {
                $out = fopen('php://output', 'w');
                // UTF-8 BOM + ';' separator so Excel (Serbian locale) opens it cleanly.
                fwrite($out, "\xEF\xBB\xBF");
                fputcsv($out, $statusHeader, ';');
                foreach ($statusRows as $row) {
                    fputcsv($out, $row, ';');
                }
                fclose($out);
            }, $filename, ['Content-Type' => 'text/csv; charset=UTF-8']);
        }

        $spreadsheet = new Spreadsheet();

        $sheet = $spreadsheet->getActiveSheet();
        $sheet->setTitle(__('Status'));
        $sheet->setCellValue('A1', $competition->name . ($this->dateRange($competition) ? ' — ' . $this->dateRange($competition) : ''));
        $sheet->getStyle('A1')->getFont()->setBold(true)->setSize(13);
        $sheet->fromArray($statusHeader, null, 'A3');
        $this->headerStyle($sheet, 'A3:J3');
        $r = 4;
        foreach ($statusRows as $row) {
            $sheet->fromArray($row, null, "A{$r}", true);
            $r++;
        }
        $totals = Competition::totalsFor($participants);
        $sheet->fromArray([__('Total'), '', '', '', '', $totals['expected'], $totals['collected'], $totals['remaining']], null, "A{$r}", true);
        $sheet->getStyle("A{$r}:J{$r}")->getFont()->setBold(true);
        $sheet->getStyle("F4:H{$r}")->getNumberFormat()->setFormatCode('#,##0.00');
        foreach (range('A', 'J') as $col) {
            $sheet->getColumnDimension($col)->setAutoSize(true);
        }

        $sheet = $spreadsheet->createSheet();
        $sheet->setTitle(__('Payments'));
        $sheet->fromArray([__('Member'), __('Payment date'), __('Amount') . " ({$cur})", __('Method'), __('Note'), __('Paid by')], null, 'A1');
        $this->headerStyle($sheet, 'A1:F1');
        $r = 2;
        foreach ($participants as $p) {
            foreach ($p->payments->sortBy('paid_at') as $pay) {
                $sheet->fromArray([
                    $p->member->name ?? '?',
                    $pay->paid_at->format('d.m.Y'),
                    (float) $pay->amount,
                    $this->methodLabel($pay->payment_method),
                    $pay->note,
                    $pay->paid_by,
                ], null, "A{$r}", true);
                $r++;
            }
        }
        $sheet->getStyle("C2:C{$r}")->getNumberFormat()->setFormatCode('#,##0.00');
        foreach (range('A', 'F') as $col) {
            $sheet->getColumnDimension($col)->setAutoSize(true);
        }

        $organizer = $this->organizerPaymentsArray($competition);
        if (count($organizer) > 0) {
            $sheet = $spreadsheet->createSheet();
            $sheet->setTitle(__('Organizer'));
            $sheet->fromArray([__('Payment date'), __('Amount') . " ({$cur})", __('Method'), __('For'), __('Ledger category'), __('Note')], null, 'A1');
            $this->headerStyle($sheet, 'A1:F1');
            $r = 2;
            foreach (collect($organizer)->sortBy('paid_at') as $pay) {
                $sheet->fromArray([
                    date('d.m.Y', strtotime($pay['paid_at'])),
                    $pay['amount'],
                    $this->methodLabel($pay['payment_method']),
                    $pay['description'],
                    $pay['ledger_category'],
                    $pay['note'],
                ], null, "A{$r}", true);
                $r++;
            }
            $sheet->fromArray([__('Total'), collect($organizer)->sum('amount')], null, "A{$r}", true);
            $sheet->getStyle("A{$r}:B{$r}")->getFont()->setBold(true);
            $sheet->getStyle("B2:B{$r}")->getNumberFormat()->setFormatCode('#,##0.00');
            foreach (range('A', 'F') as $col) {
                $sheet->getColumnDimension($col)->setAutoSize(true);
            }
        }

        if ($rooms->isNotEmpty()) {
            $this->roomsSheet($spreadsheet->createSheet(), $competition, $rooms, $participants);
        }

        $spreadsheet->setActiveSheetIndex(0);

        return response()->streamDownload(function () use ($spreadsheet) {
            (new Xlsx($spreadsheet))->save('php://output');
        }, $filename, [
            'Content-Type' => 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        ]);
    }

    // ─── Helpers ─────────────────────────────────────────────────────────────

    /**
     * XLSX "Rooms" sheet: one row per room with occupants, then room counts.
     * Children take a bed depending on their age band; cancelled participants are left out.
     */
    private function roomsSheet($sheet, Competition $competition, $rooms, $participants)
    {
        $units = $this->roomUnits($competition, $participants);

        $sheet->setTitle(__('Rooms'));
        $sheet->setCellValue('A1', $competition->name . ' — ' . __('rooms'));
        $sheet->getStyle('A1')->getFont()->setBold(true)->setSize(13);
        $sheet->fromArray([__('Room'), __('Beds'), __('Beds used'), __('Check-in'), __('Check-out'), __('Nights'), __('Occupants')], null, 'A3');
        $this->headerStyle($sheet, 'A3:G3');
        $defaults = $competition->defaultRoomDates();
        $dmy = fn ($d) => $d ? date('d.m.Y', strtotime($d)) : '';

        $r = 4;
        $bedsUsed = 0;
        foreach ($rooms as $room) {
            $inRoom = $units->where('room_id', $room->id);
            $used = $inRoom->sum('beds');
            $bedsUsed += $used;
            $dates = Competition::stayRange($inRoom->pluck('participant')->unique('id'), $defaults);
            $sheet->fromArray([
                $room->name ?: $room->number,
                $room->beds,
                $used,
                $dmy($dates['check_in']),
                $dmy($dates['check_out']),
                $dates['nights'] ?? '',
                $inRoom->map(fn ($u) => $u['label'] . ($u['extras'] ? " ({$u['extras']})" : ''))->implode("\n"),
            ], null, "A{$r}", true);
            $sheet->getStyle("G{$r}")->getAlignment()->setWrapText(true);
            $sheet->getStyle("A{$r}:G{$r}")->getAlignment()->setVertical('top');
            if ($used > $room->beds) {
                $sheet->getStyle("C{$r}")->getFont()->getColor()->setRGB('DC2626');
            }
            $r++;
        }

        // Room counts
        $r++;
        $sheet->fromArray([__('Room type'), __('Rooms')], null, "A{$r}");
        $this->headerStyle($sheet, "A{$r}:B{$r}");
        $r++;
        foreach ($rooms->groupBy('beds')->sortKeys() as $size => $group) {
            $sheet->fromArray([__(':beds-bed', ['beds' => $size]), $group->count()], null, "A{$r}", true);
            $r++;
        }
        $notInRoom = $units->filter(fn ($u) => !$rooms->contains('id', $u['room_id']))->count();
        foreach ([
            [__('Total rooms'), $rooms->count()],
            [__('Total beds'), $rooms->sum('beds')],
            [__('Beds used'), $bedsUsed],
            [__('Not in a room'), $notInRoom],
        ] as $row) {
            $sheet->fromArray($row, null, "A{$r}", true);
            $sheet->getStyle("A{$r}")->getFont()->setBold(true);
            $r++;
        }

        foreach (['A', 'B', 'C', 'D', 'E', 'F'] as $col) {
            $sheet->getColumnDimension($col)->setAutoSize(true);
        }
        $sheet->getColumnDimension('G')->setWidth(60);
    }

    private function snapshotsArray(Competition $competition)
    {
        // Until /migrate has run, the page still works without snapshots.
        if (!\Illuminate\Support\Facades\Schema::hasTable('competition_room_snapshots')) {
            return [];
        }

        // People placed = beds taken in rooms (participant, additional people and
        // children whose age band takes a bed), using current people with the
        // snapshot's placement (incl. separated people).
        $participants = $competition->participants()->with('member:id,name')->where('status', '!=', 'cancelled')->get()->keyBy('id');
        $settings = $competition->accommodationSettings();
        $defaults = $competition->defaultRoomDates();
        $beds = function ($sp) use ($participants, $competition, $settings, $defaults) {
            $p = $participants->get($sp['id']);
            if (!$p) {
                return 0;
            }
            $q = clone $p;
            $q->competition_room_id = $sp['room_number'] !== null ? -1 : null;
            $q->split_extras = collect($sp['split'] ?? [])->map(fn ($n) => $n !== null ? -1 : null)->all() ?: null;
            return collect($competition->unitsFor($q, $settings, $defaults))->whereNotNull('room_id')->sum('beds');
        };

        return $competition->roomSnapshots()->with('creator:id,name')->get()->map(fn ($s) => [
            'id' => $s->id,
            'name' => $s->name,
            'created_at' => $s->created_at->format('Y-m-d H:i'),
            'created_by' => $s->creator->name ?? null,
            'rooms' => count($s->data['rooms'] ?? []),
            'placed' => collect($s->data['participants'] ?? [])->sum($beds),
        ])->values();
    }

    private function roomsArray(Competition $competition)
    {
        return $competition->rooms()->get(['id', 'number', 'name', 'beds']);
    }

    /**
     * Beds a participant's party takes and each child's age/band, for the UI.
     */
    private function bedsInfo(Competition $competition, CompetitionParticipant $p)
    {
        return [
            'beds' => $competition->bedsFor($p),
            'units' => $competition->unitsFor($p),
            'children' => collect($competition->childrenOf($p))
                ->map(fn ($c) => ['age' => $c['age'], 'band' => $c['band'], 'takes_bed' => $c['takes_bed']])
                ->values(),
        ];
    }

    /**
     * Room planner units (participant + additional people with them, and each
     * separated person) for active participants, each with its participant.
     */
    private function roomUnits(Competition $competition, $participants)
    {
        $settings = $competition->accommodationSettings();
        $defaults = $competition->defaultRoomDates();

        return collect($participants)->where('status', '!=', 'cancelled')
            ->flatMap(fn ($p) => collect($competition->unitsFor($p, $settings, $defaults))->map(fn ($u) => $u + ['participant' => $p]))
            ->values();
    }

    private function isStaff()
    {
        $user = auth()->user();
        return $user && ($user->isAdmin() || $user->isSuperuser());
    }

    /**
     * Staff, or an active participant of this competition marked as a room editor.
     */
    private function authorizeRoomEditor(?Competition $competition)
    {
        if (!$competition) {
            abort(404);
        }
        if ($this->isStaff()) {
            return;
        }

        $memberId = optional(auth()->user()->member)->id;
        $allowed = $memberId && $competition->participants()
            ->where('member_id', $memberId)
            ->where('status', '!=', 'cancelled')
            ->where('can_edit_rooms', true)
            ->exists();

        abort_unless($allowed, 403, __('You cannot edit the room planner for this competition'));
    }

    private function validateCompetition(Request $request)
    {
        return $request->validate([
            'name' => 'required|string|max:255',
            'location' => 'nullable|string|max:255',
            'start_date' => 'nullable|date',
            'end_date' => 'nullable|date|after_or_equal:start_date',
            'default_fee' => 'nullable|numeric|min:0',
            'currency' => ['required', Rule::in(Competition::CURRENCIES)],
            'status' => ['required', Rule::in(Competition::STATUSES)],
            'notes' => 'nullable|string|max:2000',
        ]);
    }

    private function validatePayment(Request $request, Competition $competition)
    {
        $data = $this->withPaymentCurrency($request, $competition, [
            'amount' => 'required|numeric|gt:0',
            'paid_at' => 'required|date',
            'payment_method' => ['required', Rule::in(CompetitionPayment::METHODS)],
            'post_to_ledger' => 'boolean',
            'note' => 'nullable|string|max:255',
            'paid_by_member_id' => 'nullable|integer|exists:members,id',
            'paid_by' => 'nullable|string|max:100',
            'party_slot' => ['nullable', 'regex:/^(athlete|supporter|child):[1-9][0-9]?$/'],
        ]);

        // Paid by: a club member, or a typed name (e.g. a guest); null = the participant.
        // A member's name is kept in paid_by too.
        $payerId = $data['paid_by_member_id'] ?? null;
        $payerText = trim((string) ($data['paid_by'] ?? ''));
        unset($data['paid_by_member_id'], $data['paid_by']);
        if (!CompetitionParticipant::hasExtraNames()) {
            unset($data['party_slot']);
        } else {
            $data['party_slot'] = $data['party_slot'] ?? null;
            $data['paid_by'] = $payerId ? Member::whereKey($payerId)->value('name') : ($payerText !== '' ? mb_substr($payerText, 0, 100) : null);
            if (CompetitionPayment::hasPaidByMember()) {
                $data['paid_by_member_id'] = $payerId ?: null;
            }
        }

        return $data;
    }

    private function competitionArray(Competition $competition)
    {
        return [
            'id' => $competition->id,
            'name' => $competition->name,
            'location' => $competition->location,
            'start_date' => $competition->start_date?->format('Y-m-d'),
            'end_date' => $competition->end_date?->format('Y-m-d'),
            'date_range' => $this->dateRange($competition),
            'default_fee' => $competition->default_fee !== null ? (float) $competition->default_fee : null,
            'currency' => $competition->currency,
            'status' => $competition->status,
            'notes' => $competition->notes,
            'room_types' => $competition->roomTypes(),
            'rooms_visible' => (bool) $competition->rooms_visible,
            'room_dates' => $competition->defaultRoomDates(),
        ];
    }

    /**
     * "27–31 May 2027", "30 May – 2 Jun 2027", "22 Aug 2027" or ''.
     */
    private function dateRange(Competition $competition)
    {
        $start = $competition->start_date;
        $end = $competition->end_date;
        if (!$start) {
            return '';
        }
        // "27. maj 2027." in Serbian.
        [$day, $month, $full] = app()->getLocale() === 'sr' ? ['j.', 'j. M', 'j. M Y.'] : ['j', 'j M', 'j M Y'];
        if (!$end || $end->isSameDay($start)) {
            return $start->translatedFormat($full);
        }
        if ($start->format('Y-m') === $end->format('Y-m')) {
            return $start->format($day) . '–' . $end->translatedFormat($full);
        }
        if ($start->format('Y') === $end->format('Y')) {
            return $start->translatedFormat($month) . ' – ' . $end->translatedFormat($full);
        }

        return $start->translatedFormat($full) . ' – ' . $end->translatedFormat($full);
    }

    private function methodLabel($method)
    {
        return ['cash' => __('Cash'), 'bank_transfer' => __('Bank transfer'), 'other' => __('Other')][$method] ?? '';
    }

    private function headerStyle($sheet, string $range)
    {
        $sheet->getStyle($range)->applyFromArray([
            'font' => ['bold' => true, 'color' => ['rgb' => 'FFFFFF']],
            'fill' => ['fillType' => Fill::FILL_SOLID, 'startColor' => ['rgb' => '2563EB']],
        ]);
    }
}
