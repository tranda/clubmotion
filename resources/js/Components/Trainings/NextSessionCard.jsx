import { useState } from 'react';
import { Link, router, usePage } from '@inertiajs/react';
import { TYPE_LABELS, isToday, todayIso } from './shared';
import ShareWhatsApp, { appUrl } from '../ShareWhatsApp';

const TYPE_SR = { water: 'voda', gym: 'teretana' };

const SHOWN_NAMES = 12;

// Home page: the next scheduled training with an "I'm coming" button and who is coming.
export default function NextSessionCard({ session }) {
    const { errors = {}, impersonating, auth } = usePage().props;
    const canManage = ['admin', 'superuser'].includes(auth?.user?.role?.name);
    const [busy, setBusy] = useState(false);
    const [showAll, setShowAll] = useState(false);

    const payload = { date: session.date, session_type_id: session.session_type.id, start: session.start };
    const options = { preserveScroll: true, onStart: () => setBusy(true), onFinish: () => setBusy(false) };
    const signUp = () => router.post('/next-training/signup', payload, options);
    const cancel = () => router.delete('/next-training/signup', { ...options, data: payload });

    const names = showAll ? session.coming : session.coming.slice(0, SHOWN_NAMES);
    const hidden = session.coming.length - names.length;
    const disabled = busy || !!impersonating;

    return (
        <div className="rounded-lg border border-gray-200 bg-white p-4 shadow-sm" style={{ borderLeft: `4px solid ${session.session_type.color}` }}>
            <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                    <div className="text-sm font-medium text-gray-500">{dayLabel(session.date)}</div>
                    <div className="text-lg font-semibold text-gray-900">
                        {session.start}{session.end ? `–${session.end}` : ''}
                        <span className="ml-2 text-base font-normal text-gray-600">
                            {session.label || session.session_type.name}
                            {session.training_type && !session.label ? ` · ${TYPE_LABELS[session.training_type]}` : ''}
                        </span>
                    </div>
                    {session.training_id && (
                        <Link href={`/trainings/${session.training_id}`} className="text-sm text-blue-600 hover:text-blue-800">
                            What's in the training →
                        </Link>
                    )}
                </div>

                {session.can_sign_up && (
                    session.mine ? (
                        <div className="flex items-center gap-3">
                            <span className="inline-flex items-center gap-1.5 rounded-full bg-green-100 px-3 py-1.5 text-sm font-semibold text-green-800">
                                ✓ You're coming
                            </span>
                            <button type="button" onClick={cancel} disabled={disabled} className="text-sm text-gray-500 hover:text-gray-700 disabled:opacity-50">
                                Cancel
                            </button>
                        </div>
                    ) : (
                        <button
                            type="button"
                            onClick={signUp}
                            disabled={disabled}
                            className="rounded-full bg-blue-600 px-5 py-2 text-sm font-semibold text-white shadow hover:bg-blue-700 disabled:bg-gray-400"
                        >
                            I'm coming
                        </button>
                    )
                )}
            </div>

            {errors.signup && <p className="mt-2 text-sm text-red-600">{errors.signup}</p>}

            {canManage && (
                <div className="mt-3">
                    <ShareWhatsApp text={shareText(session)} label="Ask on WhatsApp who's coming" />
                </div>
            )}

            <div className="mt-3 border-t border-gray-100 pt-3">
                <div className="mb-2 text-xs font-semibold uppercase tracking-wide text-gray-500">
                    {session.coming.length === 0 ? 'Nobody signed up yet' : `${session.coming.length} coming`}
                </div>
                {session.coming.length > 0 && (
                    <div className="flex flex-wrap gap-1.5">
                        {names.map((m) => (
                            <span key={m.id} className="rounded-full bg-gray-100 px-2.5 py-1 text-xs text-gray-700">{m.name}</span>
                        ))}
                        {hidden > 0 && (
                            <button type="button" onClick={() => setShowAll(true)} className="rounded-full px-2.5 py-1 text-xs text-blue-600 hover:text-blue-800">
                                +{hidden} more
                            </button>
                        )}
                    </div>
                )}
            </div>
        </div>
    );
}

// WhatsApp message (Serbian, for the club group) with the link that opens the sign-up.
function shareText(session) {
    const date = new Date(`${session.date}T00:00`);
    let day = date.toLocaleDateString('sr-Latn-RS', { weekday: 'long', day: 'numeric', month: 'long' });
    if (isToday(session.date)) day = `danas (${day})`;
    else if (dayLabel(session.date).startsWith('Tomorrow')) day = `sutra (${day})`;
    const what = session.label || TYPE_SR[session.training_type] || '';
    return `🛶 Sledeći trening: ${day} u ${session.start}${what ? ` – ${what}` : ''}\n`
        + `Javite da dolazite: ${appUrl('/next-training')}`;
}

function dayLabel(iso) {
    const date = new Date(`${iso}T00:00`);
    const long = date.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'short' });
    if (isToday(iso)) return `Today · ${long}`;
    const [y, m, d] = todayIso().split('-').map(Number);
    const tomorrow = new Date(y, m - 1, d + 1);
    return tomorrow.toDateString() === date.toDateString() ? `Tomorrow · ${long}` : long;
}
