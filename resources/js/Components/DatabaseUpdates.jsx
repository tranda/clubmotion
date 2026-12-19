import { useState } from 'react';
import { router } from '@inertiajs/react';
import ConfirmModal from './ConfirmModal';
import { __, __n } from '../i18n';

// Admin-only card (Settings → App settings): lists database migrations not yet run on this
// server and runs them (same as `php artisan migrate`).
export default function DatabaseUpdates({ status }) {
    const [confirm, setConfirm] = useState(false);
    const [running, setRunning] = useState(false);
    const pending = status.pending || [];

    const run = () => {
        setConfirm(false);
        router.post('/settings/app/database', {}, {
            preserveScroll: true,
            onStart: () => setRunning(true),
            onFinish: () => setRunning(false),
        });
    };

    return (
        <div className="bg-white rounded-lg shadow p-4">
            {status.error ? (
                <p className="text-sm text-red-700">{__('Could not read the database status: :error', { error: status.error })}</p>
            ) : pending.length === 0 ? (
                <p className="text-sm text-green-700">{__('Database is up to date.')}</p>
            ) : (
                <>
                    <p className="text-sm text-gray-700 mb-2">
                        {__n(':count update is waiting to be applied:|:count updates are waiting to be applied:', pending.length)}
                    </p>
                    <ul className="mb-3 text-xs font-mono text-gray-700 bg-gray-50 rounded p-2 space-y-0.5 overflow-x-auto">
                        {pending.map((name) => <li key={name}>{name}</li>)}
                    </ul>
                    <button
                        type="button"
                        onClick={() => setConfirm(true)}
                        disabled={running}
                        className="px-4 py-2 text-sm bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-60"
                    >
                        {running ? __('Updating…') : __('Run database updates')}
                    </button>
                </>
            )}

            {status.output && (
                <div className="mt-3">
                    <p className="text-xs text-gray-500 mb-1">{__('Last run output')}</p>
                    <pre className="text-xs bg-gray-900 text-gray-100 rounded p-2 overflow-x-auto whitespace-pre-wrap">{status.output}</pre>
                </div>
            )}

            <ConfirmModal
                open={confirm}
                title={__('Run database updates?')}
                confirmLabel={__('Run')}
                message={__n('This applies the waiting update to the live database. Already applied updates are skipped.|This applies the :count waiting updates to the live database. Already applied updates are skipped.', pending.length)}
                onConfirm={run}
                onCancel={() => setConfirm(false)}
            />
        </div>
    );
}
