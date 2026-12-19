import { useForm, usePage } from '@inertiajs/react';
import Layout from '../../Components/Layout';
import { __ } from '../../i18n';

const inputClass = 'w-full px-3 py-2 border border-gray-300 rounded-md bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent disabled:bg-gray-50 disabled:text-gray-600';

function Field({ label, error, hint, children }) {
    return (
        <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">{label}</label>
            {children}
            {hint && <p className="mt-1 text-xs text-gray-500">{hint}</p>}
            {error && <p className="mt-1 text-sm text-red-600">{error}</p>}
        </div>
    );
}

// Settings → Payment slip (QR): what the membership-fee QR code on My Payments contains.
export default function PaymentSlip({ settings, defaults }) {
    const { auth } = usePage().props;
    const isAdmin = auth.user?.role?.name === 'admin';
    const { data, setData, post, processing, errors, isDirty } = useForm(settings);

    const submit = (e) => {
        e.preventDefault();
        post('/settings/payment-slip', { preserveScroll: true });
    };

    const example = (template) => template
        .replaceAll('{month}', '12').replaceAll('{year}', '2026').replaceAll('{membership_number}', '123');

    return (
        <Layout>
            <form onSubmit={submit} className="max-w-2xl mx-auto py-6 space-y-4">
                <div>
                    <h1 className="text-2xl font-bold text-gray-900">{__('Payment slip (QR)')}</h1>
                    <p className="text-sm text-gray-600">
                        {__('Members see a QR code for this month\'s membership fee on My Payments and scan it with their bank\'s app (NBS IPS standard). The amount is the month\'s expected fee.')}
                    </p>
                </div>

                <div className="bg-white rounded-lg shadow p-4 sm:p-6 space-y-4">
                    <Field label={__('Recipient account')} error={errors.qr_account}>
                        <input value={data.qr_account} onChange={(e) => setData('qr_account', e.target.value)} disabled={!isAdmin} className={inputClass} />
                    </Field>
                    <Field label={__('Recipient (name and address)')} error={errors.qr_recipient} hint={__('Up to 70 characters in the QR code.')}>
                        <textarea rows={2} value={data.qr_recipient} onChange={(e) => setData('qr_recipient', e.target.value)} disabled={!isAdmin} className={inputClass} />
                    </Field>
                    <Field label={__('Payment code (šifra plaćanja)')} error={errors.qr_payment_code} hint={__('289 for transfers from a bank app.')}>
                        <input value={data.qr_payment_code} onChange={(e) => setData('qr_payment_code', e.target.value)} disabled={!isAdmin} className={inputClass.replace("w-full", "w-28")} />
                    </Field>
                    <Field
                        label={__('Purpose (svrha uplate)')}
                        error={errors.qr_purpose}
                        hint={__('{month}, {year} and {membership_number} are filled in, e.g. “:example”. Up to 35 characters.', { example: example(data.qr_purpose) })}
                    >
                        <input value={data.qr_purpose} onChange={(e) => setData('qr_purpose', e.target.value)} disabled={!isAdmin} className={inputClass} />
                    </Field>
                    <Field
                        label={__('Reference (poziv na broj, model 00)')}
                        error={errors.qr_reference}
                        hint={data.qr_reference
                            ? __('E.g. “00 :example”. Helps match payments to members. Leave empty for none.', { example: example(data.qr_reference) })
                            : __('Empty: no reference in the QR code.')}
                    >
                        <input value={data.qr_reference} onChange={(e) => setData('qr_reference', e.target.value)} disabled={!isAdmin} className={inputClass} />
                    </Field>
                </div>

                {isAdmin ? (
                    <div className="flex flex-wrap items-center gap-3">
                        <button type="submit" disabled={processing || !isDirty} className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:bg-gray-400">
                            {__('Save')}
                        </button>
                        <button type="button" onClick={() => setData({ ...defaults })} className="text-sm text-gray-600 hover:text-gray-800 underline">
                            {__('Fill in the club\'s defaults')}
                        </button>
                    </div>
                ) : (
                    <p className="text-sm text-gray-500">{__('Only admins can change these settings.')}</p>
                )}
            </form>
        </Layout>
    );
}
