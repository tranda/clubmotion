import { useState } from 'react';
import { router } from '@inertiajs/react';
import ConfirmModal from './ConfirmModal';
import useAddPasskey from './useAddPasskey';
import { passkeysSupported } from '../utils/passkeys';
import { __, dateLocale } from '../i18n';

const day = (iso) => new Date(iso).toLocaleDateString(dateLocale, { day: 'numeric', month: 'short', year: 'numeric' });

// My Profile: the user's own passkeys.
export default function PasskeySection({ passkeys }) {
    const [target, setTarget] = useState(null);
    const form = useAddPasskey(() => router.reload({ only: ['passkeys'] }));

    const remove = () => {
        router.delete(`/passkeys/${target.id}`, { preserveScroll: true });
        setTarget(null);
    };

    return (
        <div className="mt-6 bg-white rounded-lg shadow-md overflow-hidden">
            <div className="px-6 py-4 border-b border-gray-200">
                <h2 className="text-lg font-semibold text-gray-900">{__('Passkeys')}</h2>
                <p className="mt-1 text-sm text-gray-600">{__('Sign in with Face ID, your fingerprint or the device PIN. Your password keeps working.')}</p>
            </div>
            <div className="px-6 py-4">
                {passkeys.length > 0 && (
                    <ul className="divide-y divide-gray-200">
                        {passkeys.map((p) => (
                            <li key={p.id} className="flex items-center justify-between gap-3 py-3 first:pt-0">
                                <div className="min-w-0">
                                    <p className="text-sm font-medium text-gray-900">{p.name}</p>
                                    <p className="text-xs text-gray-500">
                                        {__('Added :date', { date: day(p.created_at) })} · {p.last_used_at ? __('last used :date', { date: day(p.last_used_at) }) : __('not used yet')}
                                    </p>
                                </div>
                                <button type="button" onClick={() => setTarget(p)} className="shrink-0 px-2 py-1 text-sm text-red-600 hover:text-red-800">
                                    {__('Remove')}
                                </button>
                            </li>
                        ))}
                    </ul>
                )}
                {passkeysSupported() ? form : (
                    <p className="text-sm text-gray-500">{__('This browser doesn\'t support passkeys. Open the app in Safari or Chrome to add one.')}</p>
                )}
            </div>

            <ConfirmModal
                open={!!target}
                title={__('Remove passkey?')}
                message={__('“:name” will no longer sign you in here. You can also delete it from the passwords on your device.', { name: target?.name })}
                confirmLabel={__('Remove')}
                danger
                onConfirm={remove}
                onCancel={() => setTarget(null)}
            />
        </div>
    );
}
