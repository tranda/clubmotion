<?php

namespace App\Http\Controllers;

use App\Models\PaymentSetting;
use App\Services\PaymentSlipQr;
use Illuminate\Http\Request;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;

// Settings → Payment slip (QR): the club's account and the texts of the membership-fee QR code.
class PaymentSlipController extends Controller
{
    public function settings()
    {
        return Inertia::render('Settings/PaymentSlip', [
            'settings' => PaymentSlipQr::settings(),
            'defaults' => PaymentSlipQr::DEFAULTS,
        ]);
    }

    public function updateSettings(Request $request)
    {
        $data = $request->validate([
            'qr_account' => 'required|string|max:30',
            'qr_recipient' => 'required|string|max:140',
            'qr_payment_code' => ['required', 'regex:/^[12]\d{2}$/'],
            'qr_purpose' => 'required|string|max:60',
            'qr_reference' => ['nullable', 'string', 'max:40', 'regex:/^[0-9\-{}a-z_]*$/'],
        ], [
            'qr_payment_code.regex' => __('Three digits starting with 1 or 2 (e.g. 289).'),
            'qr_reference.regex' => __('Digits, "-" and {membership_number}, {month}, {year} only.'),
        ]);

        if (!PaymentSlipQr::normalizeAccount($data['qr_account'])) {
            throw ValidationException::withMessages(['qr_account' => __('Not a valid account number (e.g. 265-3300310012415-13).')]);
        }

        foreach ($data as $key => $value) {
            PaymentSetting::set($key, $value ?? '');
        }

        return back()->with('success', __('Payment slip settings saved.'));
    }
}
