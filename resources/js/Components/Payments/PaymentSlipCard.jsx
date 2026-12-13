import { useEffect, useState } from 'react';
import QRCode from 'qrcode';

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

// My Payments: QR code (NBS IPS) for this month's membership fee, scanned with a banking app.
export default function PaymentSlipCard({ slip }) {
    const [image, setImage] = useState(null);
    const [error, setError] = useState(false);

    useEffect(() => {
        if (slip?.status !== 'due') return;
        QRCode.toDataURL(slip.text, { errorCorrectionLevel: 'M', margin: 2, width: 280 })
            .then(setImage)
            .catch(() => setError(true));
    }, [slip?.text, slip?.status]);

    if (!slip || slip.status === 'not_configured') return null;
    const monthLabel = `${MONTHS[slip.month - 1]} ${slip.year}`;

    if (slip.status !== 'due') {
        const text = {
            paid: `${monthLabel} is paid. Thank you!`,
            exempt: `You are exempt from the fee for ${monthLabel}.`,
            no_amount: `The fee for ${monthLabel} isn't set yet, so there is no QR code to pay it.`,
        }[slip.status];
        const style = slip.status === 'paid' ? 'bg-green-50 border-green-200 text-green-800' : 'bg-gray-50 border-gray-200 text-gray-700';
        return <div className={`mb-6 rounded-lg border px-4 py-3 text-sm ${style}`}>{text}</div>;
    }

    return (
        <div className="mb-6 bg-white rounded-lg shadow p-4 sm:p-6">
            <h2 className="text-lg font-semibold text-gray-900">Pay {monthLabel}</h2>
            <p className="text-sm text-gray-600">Scan the code with your bank's mobile app (pay with IPS QR / "Skeniraj QR kod").</p>
            <div className="mt-4 flex flex-col sm:flex-row gap-6 sm:items-start">
                <div className="shrink-0 self-center">
                    {image && <img src={image} alt={`QR code for paying ${monthLabel}`} className="w-56 h-56 sm:w-64 sm:h-64 border border-gray-200 rounded" />}
                    {!image && !error && <div className="w-56 h-56 sm:w-64 sm:h-64 bg-gray-100 rounded animate-pulse" />}
                    {error && <p className="text-sm text-red-600">Could not draw the QR code. Use the details on the right.</p>}
                </div>
                <dl className="text-sm grid grid-cols-[auto,1fr] gap-x-4 gap-y-2">
                    <dt className="text-gray-500">Amount</dt>
                    <dd className="font-semibold text-gray-900">{slip.amount.toLocaleString('sr-RS', { minimumFractionDigits: 2 })} RSD</dd>
                    <dt className="text-gray-500">Recipient</dt>
                    <dd className="text-gray-900 whitespace-pre-line">{slip.recipient}</dd>
                    <dt className="text-gray-500">Account</dt>
                    <dd className="text-gray-900 tabular-nums">{slip.account}</dd>
                    <dt className="text-gray-500">Payment code</dt>
                    <dd className="text-gray-900">{slip.payment_code}</dd>
                    <dt className="text-gray-500">Purpose</dt>
                    <dd className="text-gray-900">{slip.purpose}</dd>
                    {slip.reference && (
                        <>
                            <dt className="text-gray-500">Reference</dt>
                            <dd className="text-gray-900 tabular-nums">{slip.reference}</dd>
                        </>
                    )}
                </dl>
            </div>
            <p className="mt-4 text-xs text-gray-500">The payment shows as paid here once the club records it.</p>
        </div>
    );
}
