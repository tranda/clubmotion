import { Head } from '@inertiajs/react';
import Layout from '../../Components/Layout';
import DatabaseUpdates from '../../Components/DatabaseUpdates';
import { __, __x } from '../../i18n';

// Settings → App settings (admins only): app-level maintenance.
export default function AppSettings({ database }) {
    return (
        <Layout>
            <Head title={__('App settings')} />
            <div className="max-w-2xl mx-auto py-6 space-y-6">
                <div>
                    <h1 className="text-2xl font-bold text-gray-900">{__('App settings')}</h1>
                </div>

                <section className="space-y-2">
                    <h2 className="text-lg font-semibold text-gray-900">{__('Database updates')}</h2>
                    <p className="text-sm text-gray-600">
                        {__x('Some new versions come with database changes. Apply them here after a deploy, instead of running :command from the hosting panel.', { command: <code>php artisan migrate</code> })}
                    </p>
                    <DatabaseUpdates status={database} />
                </section>
            </div>
        </Layout>
    );
}
