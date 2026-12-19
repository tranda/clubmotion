<!DOCTYPE html>
<html lang="{{ app()->getLocale() }}">
<head>
    <meta charset="UTF-8">
    <title>{{ __('Annual Ledger Report — :year', ['year' => $year]) }}</title>
    <style>
        @page { margin: 16mm 14mm; }
        body { font-family: DejaVu Sans, sans-serif; font-size: 10px; color: #111; }
        h1 { font-size: 16px; margin: 0 0 4px; }
        h2 { font-size: 12px; margin: 14px 0 6px; padding-bottom: 2px; border-bottom: 1px solid #999; text-transform: uppercase; letter-spacing: 0.5px; color: #333; }
        .meta { color: #666; font-size: 9px; margin-bottom: 12px; }
        table { width: 100%; border-collapse: collapse; margin-bottom: 8px; }
        th, td { padding: 4px 6px; border-bottom: 1px solid #e5e5e5; }
        th { background: #f3f4f6; text-align: left; font-size: 9px; text-transform: uppercase; color: #555; }
        td.r, th.r { text-align: right; }
        .num { font-variant-numeric: tabular-nums; }
        .pos { color: #166534; }
        .neg { color: #991b1b; }
        .totals-card { width: 50%; display: inline-block; vertical-align: top; padding: 4px; box-sizing: border-box; }
        .totals-card .inner { border: 1px solid #ddd; padding: 8px; border-radius: 4px; }
        .totals-card .label { font-size: 9px; text-transform: uppercase; color: #666; }
        .totals-card .row { display: block; margin-top: 3px; }
        .totals-card .row .k { display: inline-block; width: 50%; }
        .totals-card .row .v { display: inline-block; width: 50%; text-align: right; }
        .net-row { border-top: 1px solid #ccc; padding-top: 3px; font-weight: bold; }
        .footer { margin-top: 16px; color: #999; font-size: 8px; text-align: center; }
    </style>
</head>
<body>

@php
    $fmt = fn ($n) => \App\Support\LocaleFormat::amount($n);
@endphp

<h1>{{ __('Annual Ledger Report — :year', ['year' => $year]) }}</h1>
<div class="meta">{{ __('Generated :time', ['time' => now()->format(app()->getLocale() === 'sr' ? 'd.m.Y H:i' : 'Y-m-d H:i')]) }}</div>

<h2>{{ __('Year totals') }}</h2>
<div>
    @foreach (['cash' => 'Cash RSD', 'bank' => 'Bank RSD', 'cash_eur' => 'Cash EUR', 'eur' => 'Bank EUR'] as $b => $label)
    <div class="totals-card">
        <div class="inner">
            <div class="label">{{ __($label) }}</div>
            <div class="row"><span class="k">{{ __('Opening') }}</span><span class="v num">{{ $fmt($totals['opening'][$b]) }}</span></div>
            <div class="row"><span class="k pos">{{ __('Income') }}</span><span class="v num pos">+{{ $fmt($totals['income'][$b]) }}</span></div>
            <div class="row"><span class="k neg">{{ __('Expense') }}</span><span class="v num neg">-{{ $fmt($totals['expense'][$b]) }}</span></div>
            <div class="row net-row"><span class="k">{{ __('Closing') }}</span><span class="v num">{{ $fmt($totals['closing'][$b]) }}</span></div>
        </div>
    </div>
    @endforeach
</div>

<h2>{{ __('Monthly breakdown') }}</h2>
<table>
    <thead>
        <tr>
            <th>{{ __('Month') }}</th>
            <th class="r">{{ __('Inc Cash RSD') }}</th>
            <th class="r">{{ __('Inc Bank RSD') }}</th>
            <th class="r">{{ __('Inc Cash EUR') }}</th>
            <th class="r">{{ __('Inc Bank EUR') }}</th>
            <th class="r">{{ __('Exp Cash RSD') }}</th>
            <th class="r">{{ __('Exp Bank RSD') }}</th>
            <th class="r">{{ __('Exp Cash EUR') }}</th>
            <th class="r">{{ __('Exp Bank EUR') }}</th>
            <th class="r">{{ __('End Cash RSD') }}</th>
            <th class="r">{{ __('End Bank RSD') }}</th>
            <th class="r">{{ __('End Cash EUR') }}</th>
            <th class="r">{{ __('End Bank EUR') }}</th>
        </tr>
    </thead>
    <tbody>
        @foreach ($monthly as $m)
        <tr>
            <td>{{ $m['name'] }}</td>
            <td class="r num pos">{{ $fmt($m['income']['cash']) }}</td>
            <td class="r num pos">{{ $fmt($m['income']['bank']) }}</td>
            <td class="r num pos">{{ $fmt($m['income']['cash_eur']) }}</td>
            <td class="r num pos">{{ $fmt($m['income']['eur']) }}</td>
            <td class="r num neg">{{ $fmt($m['expense']['cash']) }}</td>
            <td class="r num neg">{{ $fmt($m['expense']['bank']) }}</td>
            <td class="r num neg">{{ $fmt($m['expense']['cash_eur']) }}</td>
            <td class="r num neg">{{ $fmt($m['expense']['eur']) }}</td>
            <td class="r num">{{ $fmt($m['closing']['cash']) }}</td>
            <td class="r num">{{ $fmt($m['closing']['bank']) }}</td>
            <td class="r num">{{ $fmt($m['closing']['cash_eur']) }}</td>
            <td class="r num">{{ $fmt($m['closing']['eur']) }}</td>
        </tr>
        @endforeach
    </tbody>
</table>

<h2>{{ __('Per category') }}</h2>
<table>
    <thead>
        <tr>
            <th>{{ __('Category') }}</th>
            <th class="r">{{ __('Income') }}</th>
            <th class="r">{{ __('Expense') }}</th>
            <th class="r">{{ __('Net') }}</th>
        </tr>
    </thead>
    <tbody>
        @forelse ($categories as $c)
        <tr>
            <td>{{ $c['name'] }}</td>
            <td class="r num pos">{{ $fmt($c['income_total']) }}</td>
            <td class="r num neg">{{ $fmt($c['expense_total']) }}</td>
            <td class="r num">{{ $fmt($c['net']) }}</td>
        </tr>
        @empty
        <tr><td colspan="4" style="text-align: center; color: #999; padding: 12px;">{{ __('No data.') }}</td></tr>
        @endforelse
    </tbody>
</table>

<h2>{{ __('Member contributions (income)') }}</h2>
<table>
    <thead>
        <tr>
            <th>{{ __('Member') }}</th>
            <th class="r">{{ __('Membership') }}</th>
            <th class="r">{{ __('Registration') }}</th>
            <th class="r">{{ __('Other') }}</th>
            <th class="r">{{ __('Total') }}</th>
        </tr>
    </thead>
    <tbody>
        @forelse ($members as $m)
        <tr>
            <td>{{ $m['name'] }}</td>
            <td class="r num">{{ $fmt($m['membership']) }}</td>
            <td class="r num">{{ $fmt($m['registration']) }}</td>
            <td class="r num">{{ $fmt($m['other']) }}</td>
            <td class="r num"><strong>{{ $fmt($m['total']) }}</strong></td>
        </tr>
        @empty
        <tr><td colspan="5" style="text-align: center; color: #999; padding: 12px;">{{ __('No member-linked income.') }}</td></tr>
        @endforelse
    </tbody>
</table>

<div class="footer">ClubMotion — {{ __('Annual Ledger Report — :year', ['year' => $year]) }}</div>

</body>
</html>
