import { useState } from 'react';
import { router, usePage } from '@inertiajs/react';
import { isToday, todayIso } from './shared';
import ShareWhatsApp, { appUrl } from '../ShareWhatsApp';
import { __ } from '../../i18n';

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

// Gym training: a weightlifter; on the water: a canoe.
const icon = (o) => (o.training_type === 'gym' ? '🏋️' : '🛶');

export function signupMessage(o) {
    return `${icon(o)} Sledeći trening: ${srDay(o.date)} u ${o.start}${what(o) ? ` – ${what(o)}` : ''}\n`
        + `Javite da dolazite: ${appUrl('/next-training')}`;
}

export function cancelMessage(o) {
    const reason = o.cancelled?.reason ? ` (${o.cancelled.reason})` : '';
    return `❌ Otkazan trening: ${srDay(o.date)} u ${o.start}${what(o) ? ` – ${what(o)}` : ''}${reason}`;
}

export function backOnMessage(o) {
    return `✅ Trening ipak ima: ${srDay(o.date)} u ${o.start}${what(o) ? ` – ${what(o)}` : ''}\n`
        + `Javite da dolazite: ${appUrl('/next-training')}`;
}

const key = (o) => ({ date: o.date, session_type_id: o.session_type.id, start: o.start });

// Cancel one training (with a reason) or put it back; admins and trainers.
export function CancelTraining({ occurrence, compact = false }) {
    const { errors = {}, impersonating } = usePage().props;
    const [open, setOpen] = useState(false);
    const [reason, setReason] = useState('');
    const [notifyAll, setNotifyAll] = useState(false);
    const [notify, setNotify] = useState(true);
    const [busy, setBusy] = useState(false);
    const [backOn, setBackOn] = useState(false); // just put back on: offer the WhatsApp message
    const options = { preserveScroll: true, onStart: () => setBusy(true), onFinish: () => setBusy(false) };
    const whatsappLabel = compact ? 'WhatsApp' : __('Tell the WhatsApp group');

    if (occurrence.cancelled) {
        if (!open) {
            return (
                <div className="flex flex-wrap items-center gap-2">
                    <ShareWhatsApp text={cancelMessage(occurrence)} label={whatsappLabel} />
                    <button
                        type="button"
                        disabled={busy || !!impersonating}
                        onClick={() => { setOpen(true); setNotify(true); setNotifyAll(false); }}
                        className="px-3 py-1.5 text-sm text-gray-700 bg-gray-100 rounded-lg hover:bg-gray-200 disabled:opacity-50"
                    >
                        {__('Undo cancel')}
                    </button>
                </div>
            );
        }
        const restore = (e) => {
            e.preventDefault();
            router.delete('/schedule/cancellations', {
                ...options,
                preserveState: true,
                data: { ...key(occurrence), notify, notify_all: notify && notifyAll },
                onSuccess: () => { setOpen(false); setBackOn(true); },
            });
        };
        return (
            <form onSubmit={restore} className="w-full rounded-lg border border-green-200 bg-green-50 p-3 space-y-2">
                <label className="block text-sm font-medium text-green-900">{__('Put this training back on?')}</label>
                <label className="flex items-center gap-2 text-sm text-gray-700">
                    <input type="checkbox" checked={notify} onChange={(e) => setNotify(e.target.checked)} className="rounded border-gray-300" />
                    {__('Send a notification')}
                </label>
                {notify && (
                    <label className="flex items-center gap-2 text-sm text-gray-700 pl-6">
                        <input type="checkbox" checked={notifyAll} onChange={(e) => setNotifyAll(e.target.checked)} className="rounded border-gray-300" />
                        {__('To all members (otherwise only those who signed up)')}
                    </label>
                )}
                <div className="flex gap-2">
                    <button type="submit" disabled={busy} className="px-3 py-1.5 text-sm text-white bg-green-600 rounded-lg hover:bg-green-700 disabled:opacity-50">
                        {busy ? __('Saving…') : __('Put it back on')}
                    </button>
                    <button type="button" onClick={() => setOpen(false)} className="px-3 py-1.5 text-sm text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50">
                        {__('Keep it cancelled')}
                    </button>
                </div>
            </form>
        );
    }

    if (!open) {
        return (
            <div className="flex flex-wrap items-center gap-2">
                {backOn && <ShareWhatsApp text={backOnMessage(occurrence)} label={compact ? __('WhatsApp: back on') : __('Tell the WhatsApp group it\'s on')} />}
                <button type="button" onClick={() => { setOpen(true); setBackOn(false); }} disabled={!!impersonating} className="px-3 py-1.5 text-sm text-red-700 bg-red-50 rounded-lg hover:bg-red-100 disabled:opacity-50">
                    {__('Cancel training')}
                </button>
            </div>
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
            <label className="block text-sm font-medium text-red-900">{__('Cancel this training?')}</label>
            <input
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                maxLength={200}
                placeholder={__('Reason, e.g. loše vreme (optional)')}
                className="w-full px-3 py-2 text-sm border border-gray-300 rounded-md bg-white focus:outline-none focus:ring-2 focus:ring-red-300"
            />
            <label className="flex items-center gap-2 text-sm text-gray-700">
                <input type="checkbox" checked={notifyAll} onChange={(e) => setNotifyAll(e.target.checked)} className="rounded border-gray-300" />
                {__('Notify all members (otherwise only those who signed up)')}
            </label>
            {errors.cancel && <p className="text-sm text-red-600">{errors.cancel}</p>}
            <div className="flex gap-2">
                <button type="submit" disabled={busy} className="px-3 py-1.5 text-sm text-white bg-red-600 rounded-lg hover:bg-red-700 disabled:opacity-50">
                    {busy ? __('Cancelling…') : __('Cancel training')}
                </button>
                <button type="button" onClick={() => setOpen(false)} className="px-3 py-1.5 text-sm text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50">
                    {__('Keep it')}
                </button>
            </div>
        </form>
    );
}
