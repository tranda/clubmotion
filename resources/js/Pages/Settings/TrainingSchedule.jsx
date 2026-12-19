import { useState } from 'react';
import { Link, router, useForm, usePage } from '@inertiajs/react';
import Layout from '../../Components/Layout';
import { TYPE_LABELS } from '../../Components/Trainings/shared';
import { CancelTraining } from '../../Components/Trainings/occurrence';
import { __, dateLocale, sessionTypeName } from '../../i18n';

const inputClass = 'w-full px-3 py-2 border border-gray-300 rounded-md bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent';
const MONTHS = [__('Jan'), __('Feb'), __('Mar'), __('Apr'), __('May'), __('Jun'), __('Jul'), __('Aug'), __('Sep'), __('Oct'), __('Nov'), __('Dec')];
const WEEKDAYS = { 1: __('Monday'), 2: __('Tuesday'), 3: __('Wednesday'), 4: __('Thursday'), 5: __('Friday'), 6: __('Saturday'), 7: __('Sunday') };

// "10-01" → "1 Oct"
export function formatMonthDay(md) {
    const [m, d] = md.split('-').map(Number);
    return `${d} ${MONTHS[m - 1]}`;
}

const isoWeekday = (d) => ((d.getDay() + 6) % 7) + 1; // Monday 1 … Sunday 7

// The days of a short period (up to a week, e.g. a holiday) the next time it comes round,
// so its training gets the right weekday. Null for longer periods.
export function shortPeriodDays(period) {
    const [sm, sd] = period.start_md.split('-').map(Number);
    const [em, ed] = period.end_md.split('-').map(Number);
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const wraps = period.end_md < period.start_md;
    for (const y of [today.getFullYear() - 1, today.getFullYear(), today.getFullYear() + 1]) {
        const start = new Date(y, sm - 1, sd);
        const end = new Date(wraps ? y + 1 : y, em - 1, ed);
        if (end < today) continue;
        const length = Math.round((end - start) / 86400000) + 1;
        if (length > 7) return null;
        return Array.from({ length }, (_, i) => new Date(y, sm - 1, sd + i));
    }
    return null;
}

function Modal({ title, onClose, onSubmit, processing, children }) {
    return (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4" onClick={onClose}>
            <form onSubmit={onSubmit} onClick={(e) => e.stopPropagation()} className="bg-white rounded-lg w-full max-w-md p-6 space-y-4">
                <h2 className="text-xl font-bold text-gray-900">{title}</h2>
                {children}
                <div className="flex gap-3 pt-2">
                    <button type="submit" disabled={processing} className="flex-1 bg-blue-600 text-white px-4 py-2 rounded-md hover:bg-blue-700 disabled:bg-gray-400">
                        {__('Save')}
                    </button>
                    <button type="button" onClick={onClose} className="flex-1 bg-gray-200 text-gray-800 px-4 py-2 rounded-md hover:bg-gray-300">
                        {__('Cancel')}
                    </button>
                </div>
            </form>
        </div>
    );
}

const FieldError = ({ message }) => (message ? <p className="mt-1 text-sm text-red-600">{message}</p> : null);

// Month + day picker for a yearly date ("MM-DD").
function MonthDayInput({ label, value, onChange, error }) {
    const [m, d] = (value || '01-01').split('-').map(Number);
    const set = (month, day) => onChange(`${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`);
    return (
        <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">{label}</label>
            <div className="flex gap-2">
                <input type="number" min="1" max="31" value={d} onChange={(e) => set(m, e.target.value || 1)} required className={`${inputClass} w-20`} />
                <select value={m} onChange={(e) => set(e.target.value, d)} className={inputClass}>
                    {MONTHS.map((name, i) => <option key={name} value={i + 1}>{name}</option>)}
                </select>
            </div>
            <FieldError message={error} />
        </div>
    );
}

function PeriodForm({ period, onClose }) {
    const { data, setData, post, put, processing, errors } = useForm({
        name: period?.name ?? '',
        start_md: period?.start_md ?? '10-01',
        end_md: period?.end_md ?? '03-31',
    });

    const submit = (e) => {
        e.preventDefault();
        const options = { preserveScroll: true, onSuccess: () => onClose() };
        if (period) put(`/settings/training-schedule/periods/${period.id}`, options);
        else post('/settings/training-schedule/periods', options);
    };

    return (
        <Modal title={period ? __('Edit period') : __('Add period')} onClose={onClose} onSubmit={submit} processing={processing}>
            <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">{__('Name [thing]')}</label>
                <input value={data.name} onChange={(e) => setData('name', e.target.value)} placeholder={__('e.g. Winter')} required className={inputClass} />
                <FieldError message={errors.name} />
            </div>
            <div className="grid grid-cols-2 gap-3">
                <MonthDayInput label={__('From')} value={data.start_md} onChange={(v) => setData('start_md', v)} error={errors.start_md} />
                <MonthDayInput label={__('To (inclusive)')} value={data.end_md} onChange={(v) => setData('end_md', v)} error={errors.end_md} />
            </div>
            <p className="text-xs text-gray-500">
                {__('Repeats every year and may run over New Year (e.g. 1 Oct → 31 Mar). Periods may overlap: on shared days the shorter one applies, so a break (a period with no trainings) can be put inside a longer one.')}
            </p>
        </Modal>
    );
}

function SlotForm({ period, slot, sessionTypes, onClose }) {
    const days = shortPeriodDays(period);
    const firstDay = days && (days.find((d) => d >= new Date(new Date().toDateString())) || days[0]);
    const { data, setData, post, put, processing, errors } = useForm({
        weekday: slot?.weekday ?? (firstDay ? isoWeekday(firstDay) : 1),
        start_time: slot?.start_time ?? '18:00',
        end_time: slot?.end_time ?? '19:30',
        session_type_id: slot?.session_type_id ?? sessionTypes[0]?.id ?? '',
        training_type: slot?.training_type ?? 'water',
        label: slot?.label ?? '',
    });

    const submit = (e) => {
        e.preventDefault();
        const options = { preserveScroll: true, onSuccess: () => onClose() };
        if (slot) put(`/settings/training-schedule/slots/${slot.id}`, options);
        else post(`/settings/training-schedule/periods/${period.id}/slots`, options);
    };

    return (
        <Modal title={`${slot ? __('Edit training') : __('Add training')} · ${period.name}`} onClose={onClose} onSubmit={submit} processing={processing}>
            <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">{__('Day')}</label>
                <select value={data.weekday} onChange={(e) => setData('weekday', Number(e.target.value))} className={inputClass}>
                    {Object.entries(WEEKDAYS).map(([n, name]) => <option key={n} value={n}>{name}</option>)}
                </select>
                {days && (
                    <p className="mt-1 text-xs text-gray-600">
                        {days.map((d) => d.toLocaleDateString(dateLocale, { weekday: 'long', day: 'numeric', month: 'short', year: 'numeric' })).join(' · ')}
                    </p>
                )}
                {days && !days.some((d) => isoWeekday(d) === Number(data.weekday)) && (
                    <p className="mt-1 text-xs font-medium text-red-600">
                        {__('This period has no :weekday, so the training would not take place.', { weekday: WEEKDAYS[data.weekday] })}
                    </p>
                )}
                <FieldError message={errors.weekday} />
            </div>
            <div className="grid grid-cols-2 gap-3">
                <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">{__('From')}</label>
                    <input type="time" value={data.start_time} onChange={(e) => setData('start_time', e.target.value)} required className={inputClass} />
                    <FieldError message={errors.start_time} />
                </div>
                <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">{__('To')}</label>
                    <input type="time" value={data.end_time || ''} onChange={(e) => setData('end_time', e.target.value)} className={inputClass} />
                    <FieldError message={errors.end_time} />
                </div>
            </div>
            <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">{__('Attendance session type')}</label>
                <select value={data.session_type_id} onChange={(e) => setData('session_type_id', Number(e.target.value))} className={inputClass}>
                    {sessionTypes.map((t) => <option key={t.id} value={t.id}>{sessionTypeName(t.name)}</option>)}
                </select>
                <FieldError message={errors.session_type_id} />
            </div>
            <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">{__('Training content')}</label>
                <select value={data.training_type || ''} onChange={(e) => setData('training_type', e.target.value || null)} className={inputClass}>
                    {Object.entries(TYPE_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                    <option value="">{__('None [content]')}</option>
                </select>
                <p className="mt-1 text-xs text-gray-500">{__('Links the next training to that day\'s training in Trainings.')}</p>
                <FieldError message={errors.training_type} />
            </div>
            <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">{__('Label (optional)')}</label>
                <input value={data.label || ''} onChange={(e) => setData('label', e.target.value)} placeholder={__('e.g. Morning water')} className={inputClass} />
                <FieldError message={errors.label} />
            </div>
        </Modal>
    );
}

// Settings → Training schedule: parts of the year with their weekly trainings.
export default function TrainingSchedule({ ready, periods = [], sessionTypes = [], next, uncovered = [], upcoming = [], canCancel = false }) {
    const { auth } = usePage().props;
    const isAdmin = auth.user?.role?.name === 'admin';
    const [editingPeriod, setEditingPeriod] = useState(null); // period, 'new' or null
    const [editingSlot, setEditingSlot] = useState(null); // { period, slot|null }

    const removePeriod = (p) => {
        if (!confirm(__('Delete period ":name" and its trainings?', { name: p.name }))) return;
        router.delete(`/settings/training-schedule/periods/${p.id}`, { preserveScroll: true });
    };
    const removeSlot = (s) => {
        if (!confirm(__('Delete :weekday :time?', { weekday: WEEKDAYS[s.weekday], time: s.start_time }))) return;
        router.delete(`/settings/training-schedule/slots/${s.id}`, { preserveScroll: true });
    };

    if (!ready) {
        return (
            <Layout>
                <div className="max-w-3xl mx-auto py-6">
                    <h1 className="text-2xl font-bold text-gray-900 mb-4">{__('Training schedule')}</h1>
                    <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4 text-sm text-yellow-800">
                        {__('The training schedule needs a database update first.')}{' '}
                        {isAdmin ? <Link href="/settings/app" className="underline">{__('Open App settings → Database updates')}</Link> : __('Ask an admin to run the database updates.')}
                    </div>
                </div>
            </Layout>
        );
    }

    return (
        <Layout>
            <div className="max-w-3xl mx-auto py-6 space-y-4">
                <div className="flex items-center justify-between gap-3">
                    <div>
                        <h1 className="text-2xl font-bold text-gray-900">{__('Training schedule')}</h1>
                        <p className="text-sm text-gray-600">
                            {__('Weekly trainings for each part of the year. Where periods overlap, the shorter one applies. Members sign up for the next training on the Home page.')}
                        </p>
                    </div>
                    {isAdmin && (
                        <button type="button" onClick={() => setEditingPeriod('new')} className="shrink-0 px-4 py-2 bg-blue-600 text-white text-sm rounded-md hover:bg-blue-700">
                            {__('+ Add period')}
                        </button>
                    )}
                </div>

                <div className="bg-white rounded-lg shadow px-4 py-3 text-sm">
                    <span className="text-gray-500">{__('Next training:')} </span>
                    {next ? (
                        <span className="font-medium text-gray-900">
                            {new Date(`${next.date}T00:00`).toLocaleDateString(dateLocale, { weekday: 'long', day: 'numeric', month: 'short' })}, {next.start}{next.end ? `–${next.end}` : ''} · {sessionTypeName(next.session_type.name)}
                            {next.label ? ` · ${next.label}` : ''}
                        </span>
                    ) : (
                        <span className="text-gray-500">{__('none in the next two weeks')}</span>
                    )}
                </div>

                {upcoming.length > 0 && <Upcoming list={upcoming} canCancel={canCancel} />}

                {periods.length > 0 && uncovered.length > 0 && (
                    <div className="bg-yellow-50 border border-yellow-200 rounded-lg px-4 py-3 text-sm text-yellow-800">
                        {__('No period covers: :days.', { days: uncovered.map((r) => r.split(' → ').map(formatMonthDay).join(' → ')).join(', ') })}
                    </div>
                )}

                {periods.length === 0 && (
                    <div className="bg-white rounded-lg shadow p-6 text-center text-gray-500">
                        {__('No periods yet.')}{isAdmin && ` ${__('Add one (e.g. Winter 1 Oct → 31 Mar), then its weekly trainings.')}`}
                    </div>
                )}

                {periods.map((p) => (
                    <div key={p.id} className="bg-white rounded-lg shadow">
                        <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 border-b border-gray-200">
                            <div>
                                <span className="font-semibold text-gray-900">{p.name}</span>
                                <span className="ml-2 text-sm text-gray-500">{formatMonthDay(p.start_md)} → {formatMonthDay(p.end_md)}</span>
                                {p.overrides?.length > 0 && (
                                    <div className="text-xs text-amber-700">{__('Applies instead of :periods on the days they share.', { periods: p.overrides.join(', ') })}</div>
                                )}
                            </div>
                            {isAdmin && (
                                <div className="flex items-center gap-3 text-sm">
                                    <button type="button" onClick={() => setEditingSlot({ period: p, slot: null })} className="text-blue-600 hover:text-blue-800">{__('+ Training')}</button>
                                    <button type="button" onClick={() => setEditingPeriod(p)} className="text-blue-600 hover:text-blue-800">{__('Edit')}</button>
                                    <button type="button" onClick={() => removePeriod(p)} className="text-red-600 hover:text-red-800">{__('Delete')}</button>
                                </div>
                            )}
                        </div>
                        <div className="divide-y divide-gray-100">
                            {p.slots.length === 0 && (
                                <div className="px-4 py-3 text-sm text-gray-500">{p.overrides?.length > 0 ? __('No trainings in this period — a break.') : __('No trainings in this period.')}</div>
                            )}
                            {p.slots.map((s) => (
                                <div key={s.id} className="flex flex-wrap items-center justify-between gap-3 px-4 py-2.5">
                                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
                                        <span className="w-24 font-medium text-gray-900">{WEEKDAYS[s.weekday]}</span>
                                        <span className="tabular-nums text-gray-700">{s.start_time}{s.end_time ? `–${s.end_time}` : ''}</span>
                                        {s.session_type && (
                                            <span className="inline-flex items-center gap-1.5 text-gray-700">
                                                <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: s.session_type.color }} />
                                                {sessionTypeName(s.session_type.name)}
                                            </span>
                                        )}
                                        {s.training_type && <span className="text-gray-500">{TYPE_LABELS[s.training_type]}</span>}
                                        {s.label && <span className="text-gray-500">· {s.label}</span>}
                                        {(() => {
                                            const days = shortPeriodDays(p);
                                            return days && !days.some((d) => isoWeekday(d) === s.weekday)
                                                ? <span className="text-xs font-medium text-red-600">{__('No :weekday in this period – pick the right day', { weekday: WEEKDAYS[s.weekday] })}</span>
                                                : null;
                                        })()}
                                    </div>
                                    {isAdmin && (
                                        <div className="flex items-center gap-3 text-sm">
                                            <button type="button" onClick={() => setEditingSlot({ period: p, slot: s })} className="text-blue-600 hover:text-blue-800">{__('Edit')}</button>
                                            <button type="button" onClick={() => removeSlot(s)} className="text-red-600 hover:text-red-800">{__('Delete')}</button>
                                        </div>
                                    )}
                                </div>
                            ))}
                        </div>
                    </div>
                ))}
            </div>

            {editingPeriod && <PeriodForm period={editingPeriod === 'new' ? null : editingPeriod} onClose={() => setEditingPeriod(null)} />}
            {editingSlot && <SlotForm period={editingSlot.period} slot={editingSlot.slot} sessionTypes={sessionTypes} onClose={() => setEditingSlot(null)} />}
        </Layout>
    );
}

// The trainings of the next four weeks; admins and trainers cancel one ahead of time or put it back.
function Upcoming({ list, canCancel }) {
    const [showAll, setShowAll] = useState(false);
    const shown = showAll ? list : list.slice(0, 8);
    return (
        <div className="bg-white rounded-lg shadow">
            <div className="px-4 py-3 border-b border-gray-200">
                <div className="flex items-center justify-between gap-2">
                    <h2 className="font-semibold text-gray-900">{__('Upcoming trainings')}</h2>
                    <Link href="/schedule/history" className="text-sm text-blue-600 hover:text-blue-800">{__('Sign-up history →')}</Link>
                </div>
                <p className="text-xs text-gray-500">{__('The next four weeks.')}{canCancel && ` ${__('Cancel one (bad weather, competition…) or put it back; the weekly schedule stays as it is.')}`}</p>
            </div>
            <ul className="divide-y divide-gray-100">
                {shown.map((o) => (
                    <li key={`${o.date}-${o.session_type.id}-${o.start}`} className={`flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 ${o.cancelled ? 'bg-red-50' : ''}`}>
                        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
                            <span className={`w-28 font-medium ${o.cancelled ? 'text-gray-500 line-through' : 'text-gray-900'}`}>
                                {new Date(`${o.date}T00:00`).toLocaleDateString(dateLocale, { weekday: 'short', day: 'numeric', month: 'short' })}
                            </span>
                            <span className={`tabular-nums ${o.cancelled ? 'text-gray-500 line-through' : 'text-gray-700'}`}>{o.start}{o.end ? `–${o.end}` : ''}</span>
                            <span className="inline-flex items-center gap-1.5 text-gray-700">
                                <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: o.session_type.color }} />
                                {o.label || sessionTypeName(o.session_type.name)}
                            </span>
                            {o.cancelled && (
                                <span className="text-red-700 font-medium">{__('Cancelled [training]')}{o.cancelled.reason ? ` – ${o.cancelled.reason}` : ''}</span>
                            )}
                        </div>
                        {canCancel && <CancelTraining occurrence={o} compact />}
                    </li>
                ))}
            </ul>
            {list.length > shown.length && (
                <button type="button" onClick={() => setShowAll(true)} className="w-full px-4 py-2 text-sm text-blue-600 hover:bg-blue-50 border-t border-gray-100">
                    {__('Show all (:count)', { count: list.length })}
                </button>
            )}
        </div>
    );
}
