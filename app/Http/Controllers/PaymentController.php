<?php

namespace App\Http\Controllers;

use App\Models\Member;
use App\Models\MembershipPayment;
use App\Models\PaymentRatePreset;
use App\Models\PaymentSetting;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Illuminate\Support\Facades\DB;

class PaymentController extends Controller
{
    /**
     * Display payment grid for admin/superuser or redirect users to their payments
     */
    /**
     * Reject edits to a payment month before the member's registration month.
     */
    private function guardRegistration($member, $year, $month)
    {
        if ($member && $member->isBeforeRegistration($year, $month)) {
            throw new \Illuminate\Http\Exceptions\HttpResponseException(
                back()->with('error', __(':name registered on :date; payments for months before that cannot be edited.', ['name' => $member->name, 'date' => $member->registration_date->format('d.m.Y')]))
            );
        }
    }

    public function index(Request $request)
    {
        $year = $request->input('year', date('Y'));
        // Only default to 'active' if filter is not present in query at all
        $filter = $request->has('filter') ? $request->input('filter') : 'active';
        $user = auth()->user();

        // Regular users see only their own payments
        if (!$user->isAdmin() && !$user->isSuperuser()) {
            return redirect('/my-payments');
        }

        // Get members with their payments for the year
        $membersQuery = Member::with(['category', 'payments' => function($query) use ($year) {
            $query->where('payment_year', $year);
        }]);

        if ($filter === 'active') {
            $membersQuery->where('is_active', true);
        }
        // 'all' or any other value shows all members

        // Hide members who registered after the displayed year (not members yet).
        $membersQuery->where(function ($q) use ($year) {
            $q->whereNull('registration_date')->orWhere('registration_date', '<=', "{$year}-12-31");
        });

        // Hide members who left before the displayed year started.
        $membersQuery->where(function ($q) use ($year) {
            $q->whereNull('deactivation_date')->orWhere('deactivation_date', '>=', "{$year}-01-01");
        });

        $members = $membersQuery->orderBy('membership_number')->get();

        // Calculate stats
        $stats = MembershipPayment::where('payment_year', $year)
            ->selectRaw('
                COUNT(*) as total_records,
                SUM(CASE WHEN payment_status = "paid" THEN 1 ELSE 0 END) as paid_count,
                SUM(CASE WHEN payment_status = "pending" THEN 1 ELSE 0 END) as pending_count,
                SUM(CASE WHEN payment_status = "overdue" THEN 1 ELSE 0 END) as overdue_count,
                SUM(CASE WHEN payment_status = "exempt" THEN 1 ELSE 0 END) as exempt_count,
                SUM(CASE WHEN payment_status = "paid" THEN paid_amount ELSE 0 END) as total_collected
            ')
            ->first();

        // Transform data for grid display
        $gridData = $members->map(function ($member) use ($year) {
            $payments = $member->payments->keyBy('payment_month');

            $months = [];
            for ($month = 1; $month <= 12; $month++) {
                $payment = $payments->get($month);
                $months[$month] = $payment ? [
                    'id' => $payment->id,
                    'status' => $payment->payment_status,
                    'amount' => $payment->paid_amount,
                    'expected' => $payment->expected_amount,
                    'exemption' => $payment->exemption_reason,
                    'date' => $payment->payment_date?->format('d.m.Y'),
                    'method' => $payment->payment_method,
                    'is_annual' => $payment->is_annual_payment,
                    'annual_group_id' => $payment->annual_payment_group_id,
                ] : null;
            }

            return [
                'id' => $member->id,
                'name' => $member->name,
                'membership_number' => $member->membership_number,
                'exemption_status' => $member->exemption_status,
                'category' => $member->category->name ?? '',
                'registration_date' => $member->registration_date?->format('Y-m-d'),
                'months' => $months,
            ];
        });

        // Get available years from actual payment data
        $yearsInDb = MembershipPayment::select('payment_year')
            ->distinct()
            ->orderBy('payment_year', 'desc')
            ->pluck('payment_year')
            ->toArray();

        // If no data, default to current year and next year
        $availableYears = !empty($yearsInDb) ? $yearsInDb : [date('Y') + 1, date('Y')];

        // Per-month default amounts derived from active rate presets. Used to
        // pre-fill an empty cell for members who have no payment record yet
        // (e.g. members added after the year was initialized).
        $ratePresets = PaymentRatePreset::getActive();
        $monthlyDefaults = [];
        for ($month = 1; $month <= 12; $month++) {
            foreach ($ratePresets as $preset) {
                if ($month >= $preset->start_month && $month <= $preset->end_month) {
                    $monthlyDefaults[$month] = (float) $preset->rate;
                    break;
                }
            }
        }

        return Inertia::render('Payments/Index', [
            'year' => (int)$year,
            'members' => $gridData,
            'stats' => $stats,
            'availableYears' => $availableYears,
            'filter' => $filter,
            'annualConfig' => PaymentSetting::getAnnualConfig(),
            'monthlyDefaults' => $monthlyDefaults,
            'csvImportEnabled' => (bool) config('app.payments_csv_import'),
        ]);
    }

    /**
     * Show payment history for current user
     */
    public function myPayments(Request $request)
    {
        $user = auth()->user();

        if (!$user->member) {
            abort(404, __('Member profile not found'));
        }

        $year = $request->input('year', date('Y'));

        $existingPayments = $user->member->paymentsForYear($year)
            ->orderBy('payment_month')
            ->get()
            ->keyBy('payment_month');

        $payments = $this->fillMonths($existingPayments, (int) $year, $user->member);

        // Get available years from member's payment data
        $yearsInDb = MembershipPayment::where('member_id', $user->member->id)
            ->select('payment_year')
            ->distinct()
            ->orderBy('payment_year', 'desc')
            ->pluck('payment_year')
            ->toArray();

        // Competition fees across all years (not tied to the year selector).
        // Internal participant/payment notes are left out on purpose.
        $competitionFees = \App\Models\CompetitionParticipant::where('member_id', $user->member->id)
            ->where('status', '!=', 'cancelled')
            ->with(['competition', 'payments'])
            ->get()
            ->sortByDesc(fn ($p) => optional($p->competition)->start_date ?? $p->created_at)
            ->values()
            ->map(fn ($p) => [
                'id' => $p->id,
                'competition_id' => $p->competition_id,
                'can_edit_rooms' => (bool) $p->can_edit_rooms,
                'competition' => [
                    'name' => $p->competition->name ?? '?',
                    'location' => $p->competition->location ?? null,
                    'start_date' => optional($p->competition->start_date ?? null)->format('Y-m-d'),
                    'currency' => $p->competition->currency ?? 'EUR',
                ],
                'role' => $p->role ?? 'athlete',
                'stay' => $p->competition ? $p->stay($p->competition->defaultRoomDates()) : null,
                'extra_athletes' => (int) $p->extra_athletes,
                'extra_supporters' => (int) $p->extra_supporters,
                'extra_children' => (int) $p->extra_children,
                'extra_names' => $p->extraNames(),
                'fee_amount' => (float) $p->fee_amount,
                'paid_amount' => $p->paid_amount,
                'remaining_amount' => $p->remaining_amount,
                'overpaid_amount' => $p->overpaid_amount,
                'payment_status' => $p->payment_status,
                'payments' => $p->payments->map(fn ($pay) => [
                    'id' => $pay->id,
                    'amount' => (float) $pay->amount,
                    'paid_at' => optional($pay->paid_at)->format('Y-m-d'),
                    'currency' => $pay->currency,
                    'currency_amount' => $pay->currency_amount !== null ? (float) $pay->currency_amount : null,
                    'payment_method' => $pay->payment_method,
                    // For a guest's payment, empty "paid by" means the participant paid.
                    'paid_by' => $pay->paid_by ?: ($pay->party_slot ? ($p->member->name ?? null) : null),
                    // Guest this payment was for ("Ivan Aleksić (Ivana's athlete)"), or null.
                    'for' => $pay->party_slot && $p->competition
                        ? (collect($p->competition->unitsFor($p))->firstWhere('slot', $pay->party_slot)['label'] ?? null)
                        : null,
                ])->values(),
                'rooms' => $this->memberRoomPlan($p),
            ]);

        return Inertia::render('Payments/MyPayments', [
            'member' => $user->member,
            'slip' => \App\Services\PaymentSlipQr::forCurrentMonth($user->member),
            'competitionFees' => $competitionFees,
            'year' => (int)$year,
            'payments' => $payments,
            'availableYears' => !empty($yearsInDb) ? $yearsInDb : [date('Y')],
        ]);
    }

    /**
     * Initialize payment records for a year
     */
    public function showInitialize(Request $request)
    {
        $year = $request->input('year', date('Y') + 1);

        return Inertia::render('Payments/InitializeYear', [
            'year' => (int)$year,
            'memberCount' => Member::where('is_active', true)->count(),
            'presets' => PaymentRatePreset::getActive(),
        ]);
    }

    /**
     * Store initialized payment records
     */
    public function initialize(Request $request)
    {
        $request->validate([
            'year' => 'required|integer|min:2024|max:2030',
            'monthly_rates' => 'required|array',
            'monthly_rates.*' => 'nullable|numeric|min:0',
        ]);

        $year = $request->year;
        $rates = $request->monthly_rates;

        $members = Member::where('is_active', true)->get();
        $createdCount = 0;

        DB::beginTransaction();
        try {
            foreach ($members as $member) {
                for ($month = 1; $month <= 12; $month++) {
                    $expectedAmount = $rates[$month] ?? 0;

                    // Check if already exists
                    $existing = MembershipPayment::where('member_id', $member->id)
                        ->where('payment_year', $year)
                        ->where('payment_month', $month)
                        ->exists();

                    if (!$existing) {
                        MembershipPayment::create([
                            'member_id' => $member->id,
                            'payment_year' => $year,
                            'payment_month' => $month,
                            'expected_amount' => $expectedAmount,
                            'payment_status' => $member->isExempt() ? 'exempt' : null,
                            'exemption_reason' => $member->isExempt() ? $member->exemption_status : null,
                            'created_by' => auth()->id(),
                        ]);
                        $createdCount++;
                    }
                }
            }

            DB::commit();

            return redirect()->route('payments.index', ['year' => $year])
                ->with('success', trans_choice('Created :count payment record for :year|Created :count payment records for :year', $createdCount, ['year' => $year]));

        } catch (\Exception $e) {
            DB::rollBack();
            return back()->with('error', __('Failed to initialize payments: :error', ['error' => $e->getMessage()]));
        }
    }

    /**
     * Store or update a payment record
     */
    public function store(Request $request)
    {
        $request->validate([
            'member_id' => 'required|exists:members,id',
            'payment_month' => 'required|integer|min:1|max:12',
            'payment_year' => 'required|integer',
            'paid_amount' => 'nullable|numeric|min:0',
            'payment_status' => 'required|in:pending,paid,exempt,overdue',
            'payment_date' => 'nullable|date',
            'payment_method' => 'nullable|in:cash,card,bank_transfer',
            'notes' => 'nullable|string',
            'exemption_reason' => 'nullable|in:pocasni,saradnik,other',
        ]);

        $this->guardRegistration(Member::find($request->member_id), $request->payment_year, $request->payment_month);

        MembershipPayment::updateOrCreate(
            [
                'member_id' => $request->member_id,
                'payment_month' => $request->payment_month,
                'payment_year' => $request->payment_year,
            ],
            [
                'paid_amount' => $request->paid_amount,
                'payment_status' => $request->payment_status,
                'payment_date' => $request->payment_date ?? ($request->payment_status === 'paid' ? now() : null),
                'payment_method' => $request->payment_method,
                'notes' => $request->notes,
                'exemption_reason' => $request->exemption_reason,
                'created_by' => auth()->id(),
            ]
        );

        return back()->with('success', __('Payment saved successfully'));
    }

    /**
     * Update a payment record
     */
    public function update(Request $request, MembershipPayment $payment)
    {
        $request->validate([
            'paid_amount' => 'nullable|numeric|min:0',
            'payment_status' => 'required|in:pending,paid,exempt,overdue',
            'payment_date' => 'nullable|date',
            'payment_method' => 'nullable|in:cash,card,bank_transfer',
            'notes' => 'nullable|string',
            'exemption_reason' => 'nullable|in:pocasni,saradnik,other',
        ]);

        $this->guardRegistration($payment->member, $payment->payment_year, $payment->payment_month);

        $payment->update([
            'paid_amount' => $request->paid_amount,
            'payment_status' => $request->payment_status,
            'payment_date' => $request->payment_date ?? ($request->payment_status === 'paid' ? now() : $payment->payment_date),
            'payment_method' => $request->payment_method,
            'notes' => $request->notes,
            'exemption_reason' => $request->exemption_reason,
            'created_by' => auth()->id(),
        ]);

        return back()->with('success', __('Payment updated successfully'));
    }

    /**
     * Delete a payment record
     */
    public function destroy(MembershipPayment $payment)
    {
        $this->guardRegistration($payment->member, $payment->payment_year, $payment->payment_month);

        $payment->delete();

        return back()->with('success', __('Payment deleted successfully'));
    }

    /**
     * Bulk mark payments as paid
     */
    public function bulkMarkPaid(Request $request)
    {
        $request->validate([
            'payment_ids' => 'required|array',
            'payment_ids.*' => 'exists:membership_payments,id',
            'amount' => 'required|numeric|min:0',
            'method' => 'required|in:cash,card,bank_transfer',
            'date' => 'nullable|date',
        ]);

        foreach (MembershipPayment::with('member')->whereIn('id', $request->payment_ids)->get() as $payment) {
            $this->guardRegistration($payment->member, $payment->payment_year, $payment->payment_month);
        }

        $updated = MembershipPayment::whereIn('id', $request->payment_ids)
            ->update([
                'paid_amount' => $request->amount,
                'payment_status' => 'paid',
                'payment_date' => $request->date ?? now(),
                'payment_method' => $request->method,
            ]);

        return back()->with('success', trans_choice('Marked :count payment as paid|Marked :count payments as paid', $updated));
    }

    /**
     * Show import CSV page
     */
    public function showImport()
    {
        if (!config('app.payments_csv_import')) {
            return redirect('/payments')->with('error', __('CSV import is disabled.'));
        }

        // Get available years from actual payment data
        $yearsInDb = MembershipPayment::select('payment_year')
            ->distinct()
            ->orderBy('payment_year', 'desc')
            ->pluck('payment_year')
            ->toArray();

        return Inertia::render('Payments/Import', [
            'availableYears' => !empty($yearsInDb) ? $yearsInDb : [date('Y')],
        ]);
    }

    /**
     * Import payments from CSV
     */
    public function import(Request $request)
    {
        if (!config('app.payments_csv_import')) {
            return redirect('/payments')->with('error', __('CSV import is disabled.'));
        }

        $request->validate([
            'csv_file' => 'required|file|mimes:csv,txt|max:10240',
        ]);

        $file = $request->file('csv_file');
        $csv = array_map('str_getcsv', file($file->getRealPath()));
        $header = array_shift($csv);

        $stats = ['imported' => 0, 'skipped' => 0, 'errors' => [], 'years_processed' => []];

        // Parse header to find year/month columns
        $columnMap = [];
        $monthMap = [
            'JAN' => 1, 'FEB' => 2, 'MAR' => 3, 'APR' => 4, 'MAY' => 5, 'JUN' => 6,
            'JUL' => 7, 'AUG' => 8, 'SEP' => 9, 'OCT' => 10, 'NOV' => 11, 'DEC' => 12,
            'jAN' => 1, 'fEB' => 2, 'mAR' => 3, 'aPR' => 4, 'mAJ' => 5, 'jUN' => 6,
            'jUL' => 7, 'aUG' => 8, 'sEP' => 9, 'oKT' => 10, 'nOV' => 11, 'dEC' => 12,
            'MAJ' => 5, 'OKT' => 10, // Serbian names
        ];

        foreach ($header as $colIndex => $colName) {
            $colName = trim($colName);

            // Match patterns like "JAN 2024", "jAN 2022", "MAR_2023", etc.
            if (preg_match('/^([a-zA-Z]+)\s*[_\s]?\s*(\d{4})$/i', $colName, $matches)) {
                $monthName = strtoupper(trim($matches[1]));
                $year = (int)$matches[2];

                if (isset($monthMap[$monthName])) {
                    $month = $monthMap[$monthName];
                    $columnMap[$colIndex] = ['year' => $year, 'month' => $month];

                    if (!in_array($year, $stats['years_processed'])) {
                        $stats['years_processed'][] = $year;
                    }
                }
            }
        }

        if (empty($columnMap)) {
            return back()->with('error', __('No valid date columns found. Expected format: "JAN 2024", "FEB 2024", etc.'));
        }

        DB::beginTransaction();
        try {
            foreach ($csv as $rowIndex => $row) {
                if (count($row) < 2) {
                    continue; // Skip empty rows
                }

                // First column is membership number (Članski broj)
                $membershipNumber = isset($row[0]) ? trim($row[0]) : null;
                // Second column is email
                $email = isset($row[1]) ? trim($row[1]) : null;

                // Try to find member by membership number first (more reliable), then email
                $member = null;

                if (!empty($membershipNumber) && !in_array(strtolower($membershipNumber), ['clanski broj', 'članski broj', 'membership_number'])) {
                    $member = Member::where('membership_number', $membershipNumber)->first();
                }

                if (!$member && !empty($email) && $email !== 'Email') {
                    $member = Member::whereRaw('LOWER(email) = ?', [strtolower($email)])->first();
                }

                if (!$member) {
                    $stats['skipped']++;
                    $stats['errors'][] = __('Row :row: Member not found (Number: :number, Email: :email)', ['row' => $rowIndex + 2, 'number' => $membershipNumber, 'email' => $email]);
                    continue;
                }

                // Process each date column
                foreach ($columnMap as $colIndex => $dateInfo) {
                    if (!isset($row[$colIndex])) {
                        continue;
                    }

                    $value = trim($row[$colIndex]);
                    $year = $dateInfo['year'];
                    $month = $dateInfo['month'];

                    $paymentData = [
                        'member_id' => $member->id,
                        'payment_year' => $year,
                        'payment_month' => $month,
                        'created_by' => auth()->id(),
                    ];

                    if (empty($value)) {
                        // Empty - skip or set as pending
                        continue;
                    } elseif (is_numeric($value)) {
                        // Paid payment
                        $paymentData['paid_amount'] = $value;
                        $paymentData['payment_status'] = 'paid';
                        $paymentData['payment_date'] = "{$year}-{$month}-01";
                        $paymentData['payment_method'] = 'cash';
                    } elseif (in_array(strtolower($value), ['pocasni', 'saradnik', 'free', 'exempt'])) {
                        // Exempt payment
                        $exemptionType = strtolower($value);
                        $paymentData['payment_status'] = 'exempt';
                        $paymentData['exemption_reason'] = $exemptionType;

                        // Update member exemption status (map 'free' to valid enum values)
                        $memberExemptionStatus = in_array($exemptionType, ['pocasni', 'saradnik']) ? $exemptionType : 'none';
                        if ($member->exemption_status !== $memberExemptionStatus) {
                            $member->update(['exemption_status' => $memberExemptionStatus]);
                        }
                    }

                    MembershipPayment::updateOrCreate(
                        [
                            'member_id' => $member->id,
                            'payment_year' => $year,
                            'payment_month' => $month,
                        ],
                        $paymentData
                    );
                }

                $stats['imported']++;
            }

            DB::commit();

            $yearsText = implode(', ', $stats['years_processed']);
            return redirect('/payments')
                ->with('success', __('Members imported: :count, for years: :years. Skipped: :skipped', ['count' => $stats['imported'], 'years' => $yearsText, 'skipped' => $stats['skipped']]))
                ->with('import_errors', $stats['errors']);

        } catch (\Exception $e) {
            DB::rollBack();
            return back()->with('error', __('Import failed: :error', ['error' => $e->getMessage()]));
        }
    }

    /**
     * Export template CSV
     */
    public function exportTemplate($year)
    {
        $members = Member::where('is_active', true)
            ->orderBy('membership_number')
            ->get();

        $csv = [];

        // Header
        $header = ['Email', 'Membership_Number', 'Name'];
        $months = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];

        foreach ($months as $month) {
            $header[] = "{$month}_{$year}";
        }

        $csv[] = $header;

        // Member rows
        foreach ($members as $member) {
            $row = [
                $member->email ?? '',
                $member->membership_number,
                $member->name,
            ];

            $payments = $member->paymentsForYear($year)->get()->keyBy('payment_month');

            for ($month = 1; $month <= 12; $month++) {
                $payment = $payments->get($month);

                if ($payment) {
                    if ($payment->payment_status === 'exempt') {
                        $row[] = $payment->exemption_reason;
                    } elseif ($payment->payment_status === 'paid') {
                        $row[] = $payment->paid_amount;
                    } else {
                        $row[] = '';
                    }
                } else {
                    $row[] = '';
                }
            }

            $csv[] = $row;
        }

        // Convert to CSV string
        $output = fopen('php://temp', 'r+');
        foreach ($csv as $row) {
            fputcsv($output, $row);
        }
        rewind($output);
        $csvContent = stream_get_contents($output);
        fclose($output);

        return response($csvContent)
            ->header('Content-Type', 'text/csv')
            ->header('Content-Disposition', "attachment; filename=payment_template_{$year}.csv");
    }

    /**
     * Get payment history for a specific member
     */
    public function memberHistory(Member $member, Request $request)
    {
        $year = $request->input('year', date('Y'));

        $existingPayments = $member->paymentsForYear($year)
            ->orderBy('payment_month')
            ->get()
            ->keyBy('payment_month');

        $payments = $this->fillMonths($existingPayments, (int) $year, $member);

        return Inertia::render('Payments/MemberHistory', [
            'member' => $member,
            'year' => (int)$year,
            'payments' => $payments,
            'availableYears' => range(date('Y'), 2024),
        ]);
    }

    /**
     * Show rate presets management page
     */
    public function showPresets()
    {
        return Inertia::render('Payments/RatePresets', [
            'presets' => PaymentRatePreset::orderBy('sort_order')->get(),
        ]);
    }

    /**
     * Store a new rate preset
     */
    public function storePreset(Request $request)
    {
        $request->validate([
            'name' => 'required|string|max:100',
            'start_month' => 'required|integer|min:1|max:12',
            'end_month' => 'required|integer|min:1|max:12|gte:start_month',
            'rate' => 'required|numeric|min:0',
        ]);

        $maxOrder = PaymentRatePreset::max('sort_order') ?? 0;

        PaymentRatePreset::create([
            'name' => $request->name,
            'start_month' => $request->start_month,
            'end_month' => $request->end_month,
            'rate' => $request->rate,
            'sort_order' => $maxOrder + 1,
            'is_active' => true,
        ]);

        return back()->with('success', __('Preset created successfully'));
    }

    /**
     * Update an existing rate preset
     */
    public function updatePreset(Request $request, PaymentRatePreset $preset)
    {
        $request->validate([
            'name' => 'required|string|max:100',
            'start_month' => 'required|integer|min:1|max:12',
            'end_month' => 'required|integer|min:1|max:12|gte:start_month',
            'rate' => 'required|numeric|min:0',
            'is_active' => 'boolean',
        ]);

        $preset->update($request->only(['name', 'start_month', 'end_month', 'rate', 'is_active']));

        return back()->with('success', __('Preset updated successfully'));
    }

    /**
     * Delete a rate preset
     */
    public function destroyPreset(PaymentRatePreset $preset)
    {
        $preset->delete();

        return back()->with('success', __('Preset deleted successfully'));
    }

    /**
     * Reorder presets
     */
    public function reorderPresets(Request $request)
    {
        $request->validate([
            'order' => 'required|array',
            'order.*' => 'exists:payment_rate_presets,id',
        ]);

        foreach ($request->order as $index => $id) {
            PaymentRatePreset::where('id', $id)->update(['sort_order' => $index + 1]);
        }

        return back()->with('success', __('Presets reordered successfully'));
    }

    /**
     * Show annual payment settings page
     */
    public function showAnnualSettings()
    {
        return Inertia::render('Payments/AnnualSettings', [
            'settings' => PaymentSetting::getAnnualConfig(),
        ]);
    }

    /**
     * Update annual payment settings
     */
    public function updateAnnualSettings(Request $request)
    {
        $request->validate([
            'annual_amount' => 'required|numeric|min:0',
        ]);

        PaymentSetting::set('annual_payment_amount', $request->annual_amount);

        return back()->with('success', __('Annual payment settings updated'));
    }

    /**
     * Process annual payment for a member
     */
    public function processAnnualPayment(Request $request)
    {
        $request->validate([
            'member_id' => 'required|exists:members,id',
            'start_year' => 'required|integer',
            'start_month' => 'required|integer|min:1|max:12',
            'payment_method' => 'required|in:cash,card,bank_transfer',
            'payment_date' => 'nullable|date',
        ]);

        $member = Member::findOrFail($request->member_id);
        $startYear = $request->start_year;
        $startMonth = $request->start_month;

        $this->guardRegistration($member, $startYear, $startMonth);

        $config = PaymentSetting::getAnnualConfig();
        $totalAmount = $config['annual_amount'];
        $groupId = uniqid('annual_', true);
        $paymentDate = $request->payment_date ?? now();

        DB::beginTransaction();
        try {
            $currentYear = $startYear;
            $currentMonth = $startMonth;

            for ($i = 0; $i < 12; $i++) {
                $isFirstMonth = ($i === 0);

                MembershipPayment::updateOrCreate(
                    [
                        'member_id' => $member->id,
                        'payment_year' => $currentYear,
                        'payment_month' => $currentMonth,
                    ],
                    [
                        'paid_amount' => $isFirstMonth ? $totalAmount : 0,
                        'payment_status' => 'paid',
                        'payment_method' => $request->payment_method,
                        'payment_date' => $paymentDate,
                        'is_annual_payment' => true,
                        'annual_payment_group_id' => $groupId,
                        'notes' => $isFirstMonth
                            ? "Annual payment for 12 months"
                            : 'Covered by annual payment',
                        'created_by' => auth()->id(),
                    ]
                );

                // Move to next month
                $currentMonth++;
                if ($currentMonth > 12) {
                    $currentMonth = 1;
                    $currentYear++;
                }
            }

            DB::commit();
            return back()->with('success', __('Annual payment of :amount RSD processed for :name', ['amount' => $totalAmount, 'name' => $member->name]));

        } catch (\Exception $e) {
            DB::rollBack();
            return back()->with('error', __('Failed to process annual payment: :error', ['error' => $e->getMessage()]));
        }
    }

    /**
     * Get annual payment preview (for modal)
     */
    public function previewAnnualPayment(Request $request)
    {
        $config = PaymentSetting::getAnnualConfig();

        return response()->json([
            'annual_amount' => $config['annual_amount'],
        ]);
    }

    /**
     * Read-only room plan for a member, only when the competition has it
     * switched visible. Same numbers as the staff competition page: each
     * person's accommodation, paid / fee and status, and paid / fee per room.
     * A participant's guests placed in other rooms are shown there with their
     * share; the participant shows their own part.
     */
    private function memberRoomPlan(\App\Models\CompetitionParticipant $participant)
    {
        $competition = $participant->competition;
        if (!$competition || !$competition->rooms_visible) {
            return null;
        }

        $rooms = $competition->rooms()->get();
        $defaults = $competition->defaultRoomDates();
        $settings = $competition->accommodationSettings();
        $participants = $competition->participants()->withPaymentTotals()
            ->with(['member:id,name', 'payments'])
            ->where('status', '!=', 'cancelled')->get();
        $costs = $competition->accommodationCosts($participants, $rooms);
        $unitCosts = (array) $costs['units'];
        $roomCosts = (array) $costs['rooms'];

        $status = function ($fee, $paid) {
            $diff = round($paid - $fee, 2);
            if ($fee <= 0) return $paid > 0 ? 'paid' : 'no_fee';
            if ($paid <= 0) return 'unpaid';
            return $diff < 0 ? 'partial' : ($diff > 0 ? 'overpaid' : 'paid');
        };
        $amounts = fn ($fee, $paid, $st) => [
            'fee' => round($fee, 2), 'paid' => round($paid, 2),
            'remaining' => round(max($fee - $paid, 0), 2), 'overpaid' => round(max($paid - $fee, 0), 2),
            'status' => $st,
        ];

        // One entry per placement unit: participant (own part) or guest elsewhere.
        $occupants = collect();
        foreach ($participants as $p) {
            $units = $competition->unitsFor($p, $settings, $defaults);
            $guests = [];
            foreach ($units as $u) {
                if ($u['slot'] === 'main') continue;
                $share = (float) ($unitCosts[$u['key']] ?? 0);
                $paid = (float) $p->payments->where('party_slot', $u['slot'])->sum('amount');
                $guests[] = $u + ['share' => $share, 'gpaid' => $paid];
            }
            // The member's own payments (read-only), per person they were for.
            $paysFor = fn ($slot) => $p->id === $participant->id
                ? $p->payments->filter(fn ($pay) => $slot === 'main' ? !$pay->party_slot || !collect($guests)->contains('slot', $pay->party_slot) : $pay->party_slot === $slot)
                    ->map(fn ($pay) => [
                        'id' => $pay->id, 'amount' => (float) $pay->amount, 'paid_at' => optional($pay->paid_at)->format('Y-m-d'),
                        'currency' => $pay->currency, 'currency_amount' => $pay->currency_amount !== null ? (float) $pay->currency_amount : null,
                        // Empty "paid by" means the participant paid (same as the staff page).
                        'payment_method' => $pay->payment_method, 'paid_by' => $pay->paid_by ?: ($p->member->name ?? null),
                    ])->values()->all()
                : [];
            foreach ($units as $u) {
                if ($u['slot'] === 'main') {
                    if ($p->status === 'active') {
                        $fee = max((float) $p->fee_amount - array_sum(array_column($guests, 'share')), 0);
                        $paid = max($p->paid_amount - array_sum(array_column($guests, 'gpaid')), 0);
                        $money = $amounts($fee, $paid, $status($fee, $paid));
                    } else {
                        $money = $amounts((float) $p->fee_amount, $p->paid_amount, $p->payment_status);
                    }
                    $occupants->push($money + [
                        'id' => $u['key'], 'room_id' => $u['room_id'], 'kind' => 'participant', 'unit_beds' => $u['beds'],
                        'name' => $u['label'], 'extras' => $u['extras'], 'role' => $p->role ?? 'athlete',
                        'accommodation' => $unitCosts[$u['key']] ?? null,
                        'is_me' => $p->id === $participant->id, 'participant' => $p,
                        'payments' => $paysFor('main'),
                    ]);
                }
            }
            foreach ($guests as $g) {
                $occupants->push($amounts($g['share'], $g['gpaid'], $status($g['share'], $g['gpaid'])) + [
                    'id' => $g['key'], 'room_id' => $g['room_id'], 'kind' => 'guest', 'unit_beds' => $g['beds'],
                    'name' => $g['label'], 'extras' => '', 'role' => null,
                    'guest_of' => $p->member->name ?? '?',
                    'accommodation' => $g['share'],
                    'is_me' => $p->id === $participant->id, 'participant' => $p,
                    'payments' => $paysFor($g['slot']),
                ]);
            }
        }

        return $rooms->map(function ($room) use ($occupants, $defaults, $roomCosts, $participant) {
            $in = $occupants->where('room_id', $room->id)->sortBy(fn ($o) => mb_strtolower($o['name']));
            $counted = $in->filter(fn ($o) => $o['kind'] === 'guest' || $o['participant']->status === 'active');
            return \App\Models\Competition::stayRange($in->pluck('participant')->unique('id'), $defaults) + [
                'id' => $room->id,
                'title' => __('Room :room', ['room' => $room->name ?: $room->number]),
                'beds' => $room->beds,
                'used' => (int) $in->sum('unit_beds'),
                'room_total' => $roomCosts[$room->id]['total'] ?? null,
                'fee' => round($counted->sum('fee'), 2),
                'paid' => round($counted->sum('paid'), 2),
                'is_mine' => (int) $participant->competition_room_id === (int) $room->id,
                'occupants' => $in->map(fn ($o) => collect($o)->except('participant')->all())->values(),
            ];
        })->values();
    }

    /**
     * 12 months for a member's year: recorded payments, and months without a
     * record left empty (no status), as on the admin grid.
     */
    private function fillMonths($existingPayments, int $year, Member $member)
    {
        $payments = [];
        for ($month = 1; $month <= 12; $month++) {
            if ($existingPayments->has($month)) {
                $payments[] = $existingPayments->get($month);
                continue;
            }
            $payments[] = (object) [
                'id' => 'none-' . $month,
                'payment_month' => $month,
                'paid_amount' => null,
                'expected_amount' => null,
                'payment_status' => null,
                'payment_date' => null,
                'payment_method' => null,
            ];
        }

        return $payments;
    }
}
