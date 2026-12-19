import { Head, Link, useForm } from '@inertiajs/react';
import Layout from '../../Components/Layout';
import { __, __x } from '../../i18n';

// Settings → Events platform: connection to events.motion.rs (for EDBF IDs).
export default function EventsSettings({ url, club, hasKey, canEdit }) {
    const { data, setData, post, processing, errors } = useForm({ club, key: '', remove_key: false });

    const submit = (e) => {
        e.preventDefault();
        post('/settings/events', { preserveScroll: true, onSuccess: () => setData('key', '') });
    };

    const input = 'w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 text-sm';

    return (
        <Layout>
            <Head title={__('Events platform')} />
            <div className="max-w-2xl mx-auto py-6 space-y-6">
                <div>
                    <h1 className="text-2xl font-bold text-gray-900">{__('Events platform')}</h1>
                    <p className="text-sm text-gray-600">
                        {__('Connection to events.motion.rs, used to sync member data (EDBF ID, birth date, gender) with our club\'s athletes there.')}
                    </p>
                </div>

                <form onSubmit={submit} className="bg-white rounded-lg shadow p-4 sm:p-6 space-y-4">
                    {!canEdit && (
                        <p className="text-sm text-amber-800 bg-amber-50 border border-amber-200 rounded-md p-2">{__('Only admins can change the API key or club.')}</p>
                    )}
                    <fieldset disabled={!canEdit} className="space-y-4 disabled:opacity-60">
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">{__('API key')}</label>
                        <input
                            type="password"
                            autoComplete="off"
                            value={data.key}
                            onChange={(e) => setData('key', e.target.value)}
                            placeholder={hasKey ? __('Saved. Enter a new key to replace it') : __('Paste the key from events.motion.rs')}
                            className={input}
                        />
                        <p className="mt-1 text-xs text-gray-500">
                            {__x('Create it on events.motion.rs under Administration → API keys, linked to our club, with :read (to fetch) and :write (to send our data). Stored encrypted.', { read: <code>athletes.read</code>, write: <code>athletes.write</code> })}
                        </p>
                        {hasKey && !data.key && (
                            <label className="mt-2 inline-flex items-center gap-2 text-sm text-red-700">
                                <input type="checkbox" checked={data.remove_key} onChange={(e) => setData('remove_key', e.target.checked)} />
                                {__('Remove saved key')}
                            </label>
                        )}
                        {errors.key && <p className="text-sm text-red-600">{errors.key}</p>}
                    </div>

                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">{__('Club on the events platform')}</label>
                        <input value={data.club} onChange={(e) => setData('club', e.target.value)} className={input} />
                        <p className="mt-1 text-xs text-gray-500">{__('Club name exactly as on events.motion.rs (or its numeric id).')}</p>
                        {errors.club && <p className="text-sm text-red-600">{errors.club}</p>}
                    </div>

                    <p className="text-xs text-gray-500">{__('API address:')} <code>{url}</code></p>

                    {canEdit && (
                        <div className="flex justify-end">
                            <button type="submit" disabled={processing} className="px-5 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50">
                                {processing ? __('Saving…') : __('Save')}
                            </button>
                        </div>
                    )}
                    </fieldset>
                </form>

                <div className="bg-white rounded-lg shadow p-4 sm:p-6 flex flex-col sm:flex-row sm:items-center gap-3 justify-between">
                    <div>
                        <h2 className="font-semibold text-gray-900">{__('Sync with events platform')}</h2>
                        <p className="text-sm text-gray-600">{__('Match athletes to members, choose fields, then take values from events or send ours there.')}</p>
                    </div>
                    {hasKey ? (
                        <Link href="/settings/events/sync" className="shrink-0 px-4 py-2 bg-teal-600 text-white rounded-lg hover:bg-teal-700 text-center">
                            {__('Open sync')}
                        </Link>
                    ) : (
                        <span className="text-sm text-gray-400">{__('Save an API key first')}</span>
                    )}
                </div>
            </div>
        </Layout>
    );
}
