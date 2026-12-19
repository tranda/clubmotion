import { Link } from '@inertiajs/react';
import Layout from '../../Components/Layout';
import useRefreshOnReturn from '../../Components/useRefreshOnReturn';
import { __, __n, dateLocale, sessionTypeName } from '../../i18n';

// Trainers and admins: who said "I'm coming" and who withdrew, per training.
export default function SignupHistory({ ready, trainings = [], single = false, nextUrl = null }) {
    useRefreshOnReturn(['trainings']);
    return (
        <Layout>
            <div className="max-w-3xl mx-auto py-6 space-y-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                        <h1 className="text-2xl font-bold text-gray-900">{__('Sign-up history')}</h1>
                        <p className="text-sm text-gray-600">
                            {single ? __('Who signed up for this training and who withdrew.') : __('Who signed up for a training and who withdrew, newest first (last 60 days and ahead).')}
                        </p>
                    </div>
                    {single && <Link href="/schedule/history" className="text-sm text-blue-600 hover:text-blue-800">{__('All trainings →')}</Link>}
                    {!single && nextUrl && <Link href={nextUrl} className="text-sm text-blue-600 hover:text-blue-800">{__('← Next training only')}</Link>}
                </div>

                {!ready && (
                    <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4 text-sm text-yellow-800">
                        {__('The sign-up history needs a database update first:')} <Link href="/settings/app" className="underline">{__('App settings → Database updates')}</Link>.
                    </div>
                )}

                {ready && trainings.length === 0 && (
                    <div className="bg-white rounded-lg shadow p-6 text-center text-gray-500">{single ? __('Nobody has signed up or withdrawn for this training yet.') : __('No sign-ups yet.')}</div>
                )}

                {trainings.map((t) => (
                    <div key={t.key} className="bg-white rounded-lg shadow">
                        <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 border-b border-gray-200">
                            <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                                {(() => {
                                    const label = `${new Date(`${t.date}T00:00`).toLocaleDateString(dateLocale, { weekday: 'short', day: 'numeric', month: 'short' })}, ${t.start}`;
                                    const cls = `font-semibold ${t.cancelled ? 'text-gray-500 line-through' : 'text-gray-900'}`;
                                    return single
                                        ? <span className={cls}>{label}</span>
                                        : <Link href={t.url} className={`${cls} hover:text-blue-700 hover:underline`}>{label}</Link>;
                                })()}
                                {t.session_type && (
                                    <span className="inline-flex items-center gap-1.5 text-sm text-gray-700">
                                        <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: t.session_type.color }} />
                                        {sessionTypeName(t.session_type.name)}
                                    </span>
                                )}
                                {t.cancelled && <span className="text-sm font-medium text-red-700">{__('Cancelled [training]')}</span>}
                            </div>
                            <span className="text-sm text-gray-600">{__n(':count coming|:count coming', t.coming)}</span>
                        </div>
                        <ul className="divide-y divide-gray-100">
                            {t.events.map((e) => (
                                <li key={e.id} className="flex items-center justify-between gap-3 px-4 py-2 text-sm">
                                    <span className="text-gray-900">
                                        {e.name}{' '}
                                        {e.action === 'in'
                                            ? <span className="text-green-700">{__('signed up')}</span>
                                            : <span className="text-red-700">{__('withdrew')}</span>}
                                    </span>
                                    <span className="tabular-nums text-gray-500">{e.at}</span>
                                </li>
                            ))}
                        </ul>
                    </div>
                ))}
            </div>
        </Layout>
    );
}
