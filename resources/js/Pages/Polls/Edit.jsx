import { Link, useForm } from '@inertiajs/react';
import Layout from '../../Components/Layout';
import { __ } from '../../i18n';

const inputClass = 'w-full px-3 py-2 border border-gray-300 rounded-md bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent disabled:bg-gray-50 disabled:text-gray-600';

function Choice({ checked, onChange, disabled, title, text }) {
    return (
        <label className={`flex gap-3 rounded-lg border px-3 py-2.5 ${disabled ? 'opacity-60' : 'cursor-pointer'} ${checked ? 'border-blue-500 bg-blue-50' : 'border-gray-200'}`}>
            <input type="radio" checked={checked} onChange={onChange} disabled={disabled} className="mt-1 border-gray-300" />
            <span>
                <span className="block text-sm font-medium text-gray-900">{title}</span>
                <span className="block text-xs text-gray-600">{text}</span>
            </span>
        </label>
    );
}

// Admin: new poll or edit. Once someone has voted, the answers and the kind of poll stay as they are.
export default function PollEdit({ poll, hasVotes = false, pushAvailable = false }) {
    const isNew = !poll;
    const { data, setData, post, put, processing, errors } = useForm({
        question: poll?.question ?? '',
        description: poll?.description ?? '',
        anonymous: poll?.anonymous ?? false,
        multiple: poll?.multiple ?? false,
        closes_at: poll?.closes_at ?? '',
        options: poll?.options?.map((o) => o.label) ?? ['', ''],
        notify: true,
    });
    const locked = hasVotes;

    const setOption = (i, value) => setData('options', data.options.map((o, j) => (j === i ? value : o)));
    const removeOption = (i) => setData('options', data.options.filter((_, j) => j !== i));

    const submit = (e) => {
        e.preventDefault();
        if (isNew) post('/polls');
        else put(`/polls/${poll.id}`);
    };

    return (
        <Layout>
            <form onSubmit={submit} className="py-4 max-w-2xl mx-auto space-y-4">
                <div className="flex items-center justify-between gap-2">
                    <Link href={isNew ? '/polls' : `/polls/${poll.id}`} className="text-sm text-blue-600 hover:underline">{__('← Back')}</Link>
                </div>
                <h1 className="text-2xl font-bold text-gray-900">{isNew ? __('New poll') : __('Edit poll')}</h1>

                <div className="bg-white rounded-lg shadow p-4 sm:p-6 space-y-5">
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">{__('Question')}</label>
                        <input value={data.question} onChange={(e) => setData('question', e.target.value)} maxLength={300} className={inputClass} placeholder={__('E.g. Which day suits you for the end-of-season party?')} />
                        {errors.question && <p className="mt-1 text-sm text-red-600">{errors.question}</p>}
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">{__('More details')} <span className="font-normal text-gray-400">{__('(optional)')}</span></label>
                        <textarea rows={2} value={data.description} onChange={(e) => setData('description', e.target.value)} maxLength={2000} className={inputClass} />
                    </div>

                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">{__('Answers')}</label>
                        {locked && <p className="mb-2 text-xs text-amber-700">{__('Members have already voted, so the answers can\'t be changed.')}</p>}
                        <div className="space-y-2">
                            {data.options.map((o, i) => (
                                <div key={i} className="flex gap-2">
                                    <input value={o} onChange={(e) => setOption(i, e.target.value)} disabled={locked} maxLength={200} className={inputClass} placeholder={__('Answer :number', { number: i + 1 })} />
                                    {!locked && data.options.length > 2 && (
                                        <button type="button" onClick={() => removeOption(i)} aria-label={__('Remove answer :number', { number: i + 1 })} className="px-2 text-gray-400 hover:text-red-600">✕</button>
                                    )}
                                </div>
                            ))}
                        </div>
                        {!locked && data.options.length < 20 && (
                            <button type="button" onClick={() => setData('options', [...data.options, ''])} className="mt-2 text-sm text-blue-600 hover:underline">{__('+ Add answer')}</button>
                        )}
                        {errors.options && <p className="mt-1 text-sm text-red-600">{errors.options}</p>}
                    </div>

                    <div className="grid gap-2 sm:grid-cols-2">
                        <Choice checked={!data.anonymous} onChange={() => setData('anonymous', false)} disabled={locked} title={__('Public')} text={__('Everyone sees who chose what. Members can change their vote.')} />
                        <Choice checked={data.anonymous} onChange={() => setData('anonymous', true)} disabled={locked} title={__('Anonymous')} text={__('Only the counts are kept, nobody sees who chose what. Votes can\'t be changed.')} />
                        <Choice checked={!data.multiple} onChange={() => setData('multiple', false)} disabled={locked} title={__('One answer')} text={__('Each member picks one answer.')} />
                        <Choice checked={data.multiple} onChange={() => setData('multiple', true)} disabled={locked} title={__('Several answers')} text={__('Members can pick more than one.')} />
                    </div>

                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">{__('Voting closes')} <span className="font-normal text-gray-400">{__('(optional)')}</span></label>
                        <div className="flex flex-wrap items-center gap-2">
                            <input type="datetime-local" value={data.closes_at} onChange={(e) => setData('closes_at', e.target.value)} className={`${inputClass} sm:w-64`} />
                            {data.closes_at && <button type="button" onClick={() => setData('closes_at', '')} className="text-sm text-gray-600 hover:underline">{__('No end time')}</button>}
                        </div>
                        <p className="mt-1 text-xs text-gray-500">{__('Empty: open until you close it. Belgrade time.')}</p>
                        {errors.closes_at && <p className="mt-1 text-sm text-red-600">{errors.closes_at}</p>}
                    </div>

                    {isNew && pushAvailable && (
                        <label className="flex items-center gap-2 text-sm text-gray-700">
                            <input type="checkbox" checked={data.notify} onChange={(e) => setData('notify', e.target.checked)} className="rounded border-gray-300" />
                            {__('Send a notification to members who allowed notifications')}
                        </label>
                    )}
                </div>

                <div className="flex justify-end">
                    <button type="submit" disabled={processing} className="px-4 py-2 text-sm bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:bg-gray-400">
                        {processing ? __('Saving…') : isNew ? __('Open the poll') : __('Save')}
                    </button>
                </div>
            </form>
        </Layout>
    );
}
