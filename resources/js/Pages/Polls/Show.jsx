import { Link, router, usePage } from '@inertiajs/react';
import { useState } from 'react';
import Layout from '../../Components/Layout';
import ConfirmModal from '../../Components/ConfirmModal';
import { pollStatus } from '../../Components/Polls/format';
import ShareWhatsApp, { appUrl } from '../../Components/ShareWhatsApp';
import { __, __n, __x } from '../../i18n';

function Results({ poll, myChoices }) {
    const max = Math.max(0, ...poll.options.map((o) => o.votes || 0));
    return (
        <ul className="space-y-3">
            {poll.options.map((o) => {
                const pct = poll.voters ? Math.round(((o.votes || 0) / poll.voters) * 100) : 0;
                const top = o.votes > 0 && o.votes === max;
                return (
                    <li key={o.id}>
                        <div className="flex items-baseline justify-between gap-3 text-sm">
                            <span className={`text-gray-900 ${top ? 'font-semibold' : ''}`}>
                                {o.label}
                                {myChoices.includes(o.id) && <span className="ml-2 text-xs text-blue-700">{__('✓ your answer')}</span>}
                            </span>
                            <span className="shrink-0 text-gray-600 tabular-nums">{o.votes} · {pct}%</span>
                        </div>
                        <div className="mt-1 h-2 rounded bg-gray-100">
                            <div className={`h-2 rounded ${top ? 'bg-blue-600' : 'bg-blue-300'}`} style={{ width: `${pct}%` }} />
                        </div>
                        {o.names && o.names.length > 0 && (
                            <p className="mt-1 text-xs text-gray-500">{o.names.join(', ')}</p>
                        )}
                    </li>
                );
            })}
        </ul>
    );
}

export default function PollShow({ poll, voted, myChoices = [], showResults, canVote, isMember, canEdit }) {
    const { errors = {} } = usePage().props;
    const [choices, setChoices] = useState(myChoices);
    const [changing, setChanging] = useState(false);
    const [saving, setSaving] = useState(false);
    const [confirm, setConfirm] = useState(null); // 'delete' | 'vote'

    const showForm = canVote && (!voted || changing);

    const toggle = (id) => {
        if (poll.multiple) setChoices((c) => (c.includes(id) ? c.filter((x) => x !== id) : [...c, id]));
        else setChoices([id]);
    };

    const send = () => {
        router.post(`/polls/${poll.id}/vote`, { options: choices }, {
            preserveScroll: true,
            onStart: () => setSaving(true),
            onSuccess: () => setChanging(false),
            onFinish: () => setSaving(false),
        });
    };
    // Anonymous votes are final, so ask once before sending.
    const submit = (e) => {
        e.preventDefault();
        if (poll.anonymous) setConfirm('vote');
        else send();
    };

    const adminAction = (path) => router.post(`/polls/${poll.id}/${path}`, {}, { preserveScroll: true });

    return (
        <Layout>
            <div className="py-4 max-w-2xl mx-auto">
                <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
                    <Link href="/polls" className="text-sm text-blue-600 hover:underline">{__('← All polls')}</Link>
                    {canEdit && (
                        <div className="flex flex-wrap gap-2">
                            {poll.open && <ShareWhatsApp text={`🗳️ Anketa: ${poll.question}\nGlasajte u aplikaciji: ${appUrl(`/polls/${poll.id}`)}`} />}
                            <Link href={`/polls/${poll.id}/edit`} className="px-3 py-1.5 text-sm bg-gray-100 rounded-lg hover:bg-gray-200">{__('Edit')}</Link>
                            {poll.open
                                ? <button type="button" onClick={() => adminAction('close')} className="px-3 py-1.5 text-sm bg-gray-100 rounded-lg hover:bg-gray-200">{__('Close voting')}</button>
                                : <button type="button" onClick={() => adminAction('reopen')} className="px-3 py-1.5 text-sm bg-gray-100 rounded-lg hover:bg-gray-200">{__('Reopen')}</button>}
                            <button type="button" onClick={() => setConfirm('delete')} className="px-3 py-1.5 text-sm text-red-700 bg-red-50 rounded-lg hover:bg-red-100">{__('Delete')}</button>
                        </div>
                    )}
                </div>

                <div className="bg-white rounded-lg shadow p-4 sm:p-6">
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                        <span className={`px-1.5 py-0.5 rounded font-medium ${poll.open ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-600'}`}>{pollStatus(poll)}</span>
                        <span className="text-gray-400">· {__n(':count voted|:count voted', poll.voters)}</span>
                    </div>
                    <h1 className="mt-2 text-xl font-bold text-gray-900">{poll.question}</h1>
                    {poll.description && <p className="mt-2 text-gray-700 whitespace-pre-line">{poll.description}</p>}
                    <p className="mt-3 text-xs text-gray-500">
                        {poll.anonymous
                            ? __('Anonymous: nobody sees who chose what, admins included. A vote can’t be changed.')
                            : __('Public: everyone sees who chose what. You can change your vote while the poll is open.')}
                        {poll.multiple ? ' You can choose several answers.' : ''}
                    </p>

                    {showForm && (
                        <form onSubmit={submit} className="mt-5 space-y-2">
                            {poll.options.map((o) => (
                                <label key={o.id} className={`flex items-center gap-3 rounded-lg border px-3 py-2.5 cursor-pointer ${choices.includes(o.id) ? 'border-blue-500 bg-blue-50' : 'border-gray-200 hover:bg-gray-50'}`}>
                                    <input
                                        type={poll.multiple ? 'checkbox' : 'radio'}
                                        name="answer"
                                        checked={choices.includes(o.id)}
                                        onChange={() => toggle(o.id)}
                                        className={poll.multiple ? 'rounded border-gray-300' : 'border-gray-300'}
                                    />
                                    <span className="text-gray-900">{o.label}</span>
                                </label>
                            ))}
                            {errors.vote && <p className="text-sm text-red-600">{errors.vote}</p>}
                            <div className="flex items-center gap-3 pt-2">
                                <button type="submit" disabled={saving || choices.length === 0} className="px-4 py-2 text-sm bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:bg-gray-400">
                                    {saving ? __('Sending…') : voted ? __('Save my vote') : __('Vote')}
                                </button>
                                {changing && (
                                    <button type="button" onClick={() => { setChanging(false); setChoices(myChoices); }} className="text-sm text-gray-600 hover:underline">{__('Cancel')}</button>
                                )}
                            </div>
                        </form>
                    )}

                    {!showForm && showResults && (
                        <div className="mt-5">
                            {voted && (
                                <div className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-lg bg-green-50 px-3 py-2 text-sm text-green-800">
                                    <span>{__('✓ You voted.')}</span>
                                    {canVote && !poll.anonymous && (
                                        <button type="button" onClick={() => { setChoices(myChoices); setChanging(true); }} className="text-green-900 underline">{__('Change my vote')}</button>
                                    )}
                                </div>
                            )}
                            <Results poll={poll} myChoices={myChoices} />
                        </div>
                    )}

                    {!showForm && !showResults && (
                        <p className="mt-5 text-sm text-gray-600">
                            {isMember ? __('Results show once you vote or the poll closes.') : __('Only active members can vote. Results show when the poll closes.')}
                        </p>
                    )}
                    {showForm && canEdit && (
                        <div className="mt-6 border-t pt-4">
                            <h2 className="mb-3 text-sm font-semibold text-gray-500 uppercase">{__('Results so far (admins)')}</h2>
                            <Results poll={poll} myChoices={[]} />
                        </div>
                    )}
                </div>
            </div>

            <ConfirmModal
                open={confirm === 'vote'}
                title={__('Send your vote?')}
                confirmLabel={__('Vote')}
                message={__('The poll is anonymous, so the vote can\'t be changed afterwards.')}
                onConfirm={() => { setConfirm(null); send(); }}
                onCancel={() => setConfirm(null)}
            />
            <ConfirmModal
                open={confirm === 'delete'}
                title={__('Delete poll?')}
                danger
                confirmLabel={__('Delete')}
                message={__x('Delete :poll with all its votes? This can\'t be undone.', { poll: <span className="font-semibold">"{poll.question}"</span> })}
                onConfirm={() => { setConfirm(null); router.delete(`/polls/${poll.id}`); }}
                onCancel={() => setConfirm(null)}
            />
        </Layout>
    );
}
