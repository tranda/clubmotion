import { Link } from '@inertiajs/react';
import Layout from '../../Components/Layout';
import { pollStatus } from '../../Components/Polls/format';
import { __, __n } from '../../i18n';

export default function PollsIndex({ polls = [], canEdit = false, canVote = false, notReady = false }) {
    return (
        <Layout>
            <div className="py-4 max-w-3xl mx-auto">
                <div className="flex items-center justify-between gap-3 mb-4">
                    <h1 className="text-2xl font-bold text-gray-800">{__('Polls')}</h1>
                    {canEdit && (
                        <Link href="/polls/create" className="px-4 py-2 text-sm bg-blue-600 text-white rounded-lg hover:bg-blue-700">{__('+ New poll')}</Link>
                    )}
                </div>

                {notReady && (
                    <div className="mb-4 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
                        {__('Polls need a database update: Settings → App settings → Database updates.')}
                    </div>
                )}

                <div className="space-y-3">
                    {polls.map((p) => (
                        <Link key={p.id} href={`/polls/${p.id}`} className={`block bg-white rounded-lg shadow p-4 hover:shadow-md transition-shadow ${p.open ? '' : 'opacity-75'}`}>
                            <div className="flex flex-wrap items-center gap-2 text-xs">
                                <span className={`px-1.5 py-0.5 rounded font-medium ${p.open ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-600'}`}>{pollStatus(p)}</span>
                                <span className="text-gray-500">{p.anonymous ? __('Anonymous') : __('Public: names are shown')}</span>
                                <span className="text-gray-400">· {__n(':count voted|:count voted', p.voters)}</span>
                            </div>
                            <h2 className="mt-1.5 font-semibold text-gray-900">{p.question}</h2>
                            {canVote && p.open && (
                                <p className={`mt-1 text-sm ${p.voted ? 'text-gray-500' : 'text-blue-700 font-medium'}`}>{p.voted ? __('✓ You voted') : __('Vote →')}</p>
                            )}
                        </Link>
                    ))}
                    {!notReady && polls.length === 0 && <p className="text-gray-500 bg-white rounded-lg shadow p-6 text-center">{__('No polls yet.')}</p>}
                </div>
            </div>
        </Layout>
    );
}
