import { useState } from 'react';
import { Link, router, usePage } from '@inertiajs/react';
import { TYPE_LABELS, isToday, todayIso } from './shared';
import ShareWhatsApp from '../ShareWhatsApp';
import { CancelTraining, signupMessage } from './occurrence';
import { __, __n, dateLocale, sessionTypeName } from '../../i18n';

const SHOWN_NAMES = 12;

// Home page: the next scheduled training with an "I'm coming" button and who is coming.
export default function NextSessionCard({ session }) {
    const { errors = {}, impersonating, auth } = usePage().props;
    const canManage = ['admin', 'superuser', 'coach'].includes(auth?.user?.role?.name);
    const [busy, setBusy] = useState(false);
    const [showAll, setShowAll] = useState(false);

    const payload = { date: session.date, session_type_id: session.session_type.id, start: session.start };
    const options = { preserveScroll: true, onStart: () => setBusy(true), onFinish: () => setBusy(false) };
    const signUp = () => router.post('/next-training/signup', payload, options);
    const cancel = () => router.delete('/next-training/signup', { ...options, data: payload });

    const names = showAll ? session.coming : session.coming.slice(0, SHOWN_NAMES);
    const hidden = session.coming.length - names.length;
    const disabled = busy || !!impersonating;
    const cancelled = session.cancelled;

    return (
        <div
            className={`rounded-lg border p-4 shadow-sm ${cancelled ? 'border-red-200 bg-red-50' : 'border-gray-200 bg-white'}`}
            style={{ borderLeft: `4px solid ${cancelled ? '#DC2626' : session.session_type.color}` }}
        >
            {cancelled && (
                <div className="mb-2">
                    <span className="inline-block rounded bg-red-600 px-2 py-0.5 text-xs font-bold uppercase tracking-wide text-white">{__('Cancelled [training]')}</span>
                    {cancelled.reason && <span className="ml-2 text-sm font-medium text-red-800">{cancelled.reason}</span>}
                </div>
            )}
            <div>
                <div className="min-w-0">
                    <div className="text-sm font-medium text-gray-500">{dayLabel(session.date)}</div>
                    <div className={`text-lg font-semibold ${cancelled ? 'text-gray-500 line-through' : 'text-gray-900'}`}>
                        {session.start}{session.end ? `–${session.end}` : ''}
                        <span className="ml-2 text-base font-normal text-gray-600">
                            {session.label || sessionTypeName(session.session_type.name)}
                            {session.training_type && !session.label ? ` · ${TYPE_LABELS[session.training_type]}` : ''}
                        </span>
                    </div>
                    {session.training_id && (
                        <Link href={`/trainings/${session.training_id}`} className="text-sm text-blue-600 hover:text-blue-800">
                            {__('What\'s in the training →')}
                        </Link>
                    )}
                </div>
            </div>

            {session.can_sign_up && (
                session.mine ? (
                    <div className="mt-4 flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-4">
                        <div className="w-full sm:w-auto sm:min-w-[16rem] rounded-xl bg-green-100 px-6 py-3.5 text-center text-lg font-bold text-green-800">
                            {__('✓ You\'re coming')}
                        </div>
                        <button type="button" onClick={cancel} disabled={disabled} className="self-center text-sm text-gray-500 underline hover:text-gray-700 disabled:opacity-50">
                            {__('Cancel')}
                        </button>
                    </div>
                ) : (
                    <button
                        type="button"
                        onClick={signUp}
                        disabled={disabled}
                        className="mt-4 w-full sm:w-auto sm:min-w-[16rem] rounded-xl bg-blue-600 px-8 py-4 text-lg font-bold text-white shadow-md hover:bg-blue-700 active:bg-blue-800 disabled:bg-gray-400"
                    >
                        {__('I\'m coming')}
                    </button>
                )
            )}

            {errors.signup && <p className="mt-2 text-sm text-red-600">{errors.signup}</p>}

            {cancelled && session.following && (
                <p className="mt-2 text-sm text-gray-700">
                    {__('Next training after that:')} <span className="font-medium">{dayLabel(session.following.date)}, {session.following.start}</span>
                </p>
            )}

            {(canManage || session.can_cancel) && (
                <div className="mt-3 flex flex-wrap items-center gap-2">
                    {!cancelled && canManage && <ShareWhatsApp text={signupMessage(session)} label={__('Ask on WhatsApp who\'s coming')} />}
                    {session.can_cancel && <CancelTraining occurrence={session} />}
                </div>
            )}

            <div className="mt-3 border-t border-gray-100 pt-3">
                <div className="mb-2 flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold uppercase tracking-wide text-gray-500">
                        {session.coming.length === 0 ? __('Nobody signed up yet') : __n(':count coming|:count coming', session.coming.length)}
                    </span>
                    {session.history_url && (
                        <Link href={session.history_url} className="rounded-lg bg-gray-100 px-3 py-1 text-xs font-medium text-gray-700 hover:bg-gray-200">{__('Sign-up history')}</Link>
                    )}
                </div>
                {session.coming.length > 0 && (
                    <>
                        {/* Two columns when the longest names fit, otherwise one (phones). */}
                        <ol className="grid gap-x-6" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(max(14rem, calc(50% - 0.75rem)), 1fr))' }}>
                            {names.map((m, i) => (
                                <li key={m.id} className="flex items-baseline gap-2 border-b border-gray-100 py-1.5 text-sm text-gray-800">
                                    <span className="w-5 shrink-0 text-right text-xs tabular-nums text-gray-400">{i + 1}.</span>
                                    <span className="min-w-0">{m.name}</span>
                                </li>
                            ))}
                        </ol>
                        {hidden > 0 && (
                            <button type="button" onClick={() => setShowAll(true)} className="mt-2 text-sm text-blue-600 hover:text-blue-800">
                                {__('Show all :count', { count: session.coming.length })}
                            </button>
                        )}
                    </>
                )}
            </div>
        </div>
    );
}

function dayLabel(iso) {
    const date = new Date(`${iso}T00:00`);
    const long = date.toLocaleDateString(dateLocale, { weekday: 'long', day: 'numeric', month: 'short' });
    if (isToday(iso)) return `${__('Today')} · ${long}`;
    const [y, m, d] = todayIso().split('-').map(Number);
    const tomorrow = new Date(y, m - 1, d + 1);
    return tomorrow.toDateString() === date.toDateString() ? `${__('Tomorrow')} · ${long}` : long;
}
