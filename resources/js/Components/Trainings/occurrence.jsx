import { useState } from 'react';
import { router, usePage } from '@inertiajs/react';
import { isToday, todayIso } from './shared';
import ShareWhatsApp, { appUrl } from '../ShareWhatsApp';

const TYPE_SR = { water: 'voda', gym: 'teretana' };

function isTomorrow(iso) {
    const [y, m, d] = todayIso().split('-').map(Number);
    const t = new Date(y, m - 1, d + 1);
    return `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, '0')}-${String(t.getDate()).padStart(2, '0')}` === iso;
}

// "sutra (utorak, 15. decembar)" for WhatsApp messages in Serbian.
export function srDay(iso) {
    const day = new Date(`${iso}T00:00`).toLocaleDateString('sr-Latn-RS', { weekday: 'long', day: 'numeric', month: 'long' });
    if (isToday(iso)) return `danas (${day})`;
    if (isTomorrow(iso)) return `sutra (${day})`;
    return day;
}

function what(o) {
    return o.label || TYPE_SR[o.training_type] || '';
}

export function signupMessage(o) {
    return `🛶 Sledeći trening: ${srDay(o.date)} u ${o.start}${what(o) ? ` – ${what(o)}` : ''}\n`
        + `Javite da dolazite: ${appUrl('/next-training')}`;
}

export function cancelMessage(o) {
    const reason = o.cancelled?.reason ? ` (${o.cancelled.reason})` : '';
    return `❌ Otkazan trening: ${srDay(o.date)} u ${o.start}${what(o) ? ` – ${what(o)}` : ''}${reason}`;
}

const key = (o) => ({ date: o.date, session_type_id: o.session_type.id, start: o.start });

// Cancel one training (with a reason) or put it back; admins and trainers.
export function CancelTraining({ occurrence, compact = false }) {
    const { errors = {}, impersonating } = usePage().props;
    const [open, setOpen] = useState(false);
    const [reason, setReason] = useState('');
    const [notifyAll, setNotifyAll] = useState(false);
    const [busy, setBusy] = useState(false);
    const options = { preserveScroll: true, onStart: () => setBusy(true), onFinish: () => setBusy(false) };

    if (occurrence.cancelled) {
        return (
            <div className="flex flex-wrap items-center gap-2">
                <ShareWhatsApp text={cancelMessage(occurrence)} label={compact ? 'WhatsApp' : 'Tell the WhatsApp group'} />
                <button
                    type="button"
                    disabled={busy || !!impersonating}
                    onClick={() => router.delete('/schedule/cancellations', { ...options, data: key(occurrence) })}
                    className="px-3 py-1.5 text-sm text-gray-700 bg-gray-100 rounded-lg hover:bg-gray-200 disabled:opacity-50"
                >
                    Undo cancel
                </button>
            </div>
        );
    }

    if (!open) {
        return (
            <button type="button" onClick={() => setOpen(true)} disabled={!!impersonating} className="px-3 py-1.5 text-sm text-red-700 bg-red-50 rounded-lg hover:bg-red-100 disabled:opacity-50">
                Cancel training
            </button>
        );
    }

    const submit = (e) => {
        e.preventDefault();
        router.post('/schedule/cancellations', { ...key(occurrence), reason, notify_all: notifyAll }, {
            ...options,
            onSuccess: () => { setOpen(false); setReason(''); },
        });
    };

    return (
        <form onSubmit={submit} className="w-full rounded-lg border border-red-200 bg-red-50 p-3 space-y-2">
            <label className="block text-sm font-medium text-red-900">Cancel this training?</label>
            <input
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                maxLength={200}
                placeholder="Reason, e.g. loše vreme (optional)"
                className="w-full px-3 py-2 text-sm border border-gray-300 rounded-md bg-white focus:outline-none focus:ring-2 focus:ring-red-300"
            />
            <label className="flex items-center gap-2 text-sm text-gray-700">
                <input type="checkbox" checked={notifyAll} onChange={(e) => setNotifyAll(e.target.checked)} className="rounded border-gray-300" />
                Notify all members (otherwise only those who signed up)
            </label>
            {errors.cancel && <p className="text-sm text-red-600">{errors.cancel}</p>}
            <div className="flex gap-2">
                <button type="submit" disabled={busy} className="px-3 py-1.5 text-sm text-white bg-red-600 rounded-lg hover:bg-red-700 disabled:opacity-50">
                    {busy ? 'Cancelling…' : 'Cancel training'}
                </button>
                <button type="button" onClick={() => setOpen(false)} className="px-3 py-1.5 text-sm text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50">
                    Keep it
                </button>
            </div>
        </form>
    );
}
