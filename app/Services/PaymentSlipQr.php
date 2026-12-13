<?php

namespace App\Services;

use App\Models\Member;
use App\Models\MembershipPayment;
use App\Models\PaymentSetting;
use Carbon\Carbon;

// NBS IPS QR code ("Nalog za uplatu", K:PR) for the membership fee of the current month.
// Banking apps in Serbia scan it and fill the payment order.
class PaymentSlipQr
{
    // Defaults: the club's payment slip (motion.rs/uplatnica). Admins change them in Settings.
    public const DEFAULTS = [
        'qr_account' => '265-3300310012415-13',
        'qr_recipient' => "SRU Motion\nSinđelićeva 46, Zemun",
        'qr_payment_code' => '289',
        'qr_purpose' => 'Članarina {month}/{year}',
        'qr_reference' => '{membership_number}',
    ];

    public static function settings(): array
    {
        $out = [];
        foreach (self::DEFAULTS as $key => $default) {
            $out[$key] = (string) PaymentSetting::get($key, $default);
        }
        return $out;
    }

    // "265-3300310012415-13" → "265330031001241513" (18 digits), or null when not a valid account.
    public static function normalizeAccount(string $account): ?string
    {
        $account = trim($account);
        if (preg_match('/^(\d{3})-(\d{1,13})-(\d{2})$/', $account, $m)) {
            $digits = $m[1] . str_pad($m[2], 13, '0', STR_PAD_LEFT) . $m[3];
        } else {
            $digits = preg_replace('/\D/', '', $account);
        }
        if (strlen($digits) !== 18) return null;
        return self::mod97($digits) === 1 ? $digits : null; // control number (ISO 7064, mod 97)
    }

    // What the member pays for the current month: the QR text, or why there is none.
    public static function forCurrentMonth(Member $member): array
    {
        $now = Carbon::now('Europe/Belgrade');
        $month = (int) $now->month;
        $year = (int) $now->year;
        $base = ['month' => $month, 'year' => $year];

        $s = self::settings();
        $account = self::normalizeAccount($s['qr_account']);
        if (!$account) return $base + ['status' => 'not_configured'];

        $payment = MembershipPayment::where('member_id', $member->id)
            ->where('payment_year', $year)->where('payment_month', $month)->first();

        if ($payment && in_array($payment->payment_status, ['paid', 'exempt'], true)) {
            return $base + ['status' => $payment->payment_status];
        }

        $amount = $payment && $payment->expected_amount !== null
            ? round((float) $payment->expected_amount - (float) ($payment->paid_amount ?? 0), 2)
            : null;
        if (!$amount || $amount <= 0) return $base + ['status' => 'no_amount'];

        $vars = [
            '{month}' => str_pad((string) $month, 2, '0', STR_PAD_LEFT),
            '{year}' => (string) $year,
            '{membership_number}' => (string) $member->membership_number,
        ];
        $purpose = self::clean(strtr($s['qr_purpose'], $vars), 35);
        $reference = substr(preg_replace('/[^0-9-]/', '', strtr($s['qr_reference'], $vars)), 0, 23);
        $recipient = self::clean(implode("\r\n", array_filter(array_map('trim', preg_split('/\R/', $s['qr_recipient'])))), 70);

        $fields = [
            'K' => 'PR',
            'V' => '01',
            'C' => '1',
            'R' => $account,
            'N' => $recipient,
            'I' => 'RSD' . number_format($amount, 2, ',', ''),
            'P' => self::clean($member->name, 70),
            'SF' => $s['qr_payment_code'],
            'S' => $purpose,
            'RO' => $reference !== '' ? '00' . $reference : null,
        ];
        $text = implode('|', array_map(
            fn ($k) => "$k:{$fields[$k]}",
            array_keys(array_filter($fields, fn ($v) => $v !== null && $v !== ''))
        ));

        return $base + [
            'status' => 'due',
            'amount' => $amount,
            'account' => $s['qr_account'],
            'recipient' => $s['qr_recipient'],
            'payment_code' => $s['qr_payment_code'],
            'purpose' => $purpose,
            'reference' => $reference !== '' ? '00 ' . $reference : null,
            'text' => $text,
        ];
    }

    // Remainder of a long digit string divided by 97 (no bcmath needed).
    private static function mod97(string $digits): int
    {
        $r = 0;
        foreach (str_split($digits) as $d) $r = ($r * 10 + (int) $d) % 97;
        return $r;
    }

    // No "|" (field separator), at most $max characters.
    private static function clean(string $value, int $max): string
    {
        return mb_substr(str_replace('|', ' ', trim($value)), 0, $max);
    }
}
