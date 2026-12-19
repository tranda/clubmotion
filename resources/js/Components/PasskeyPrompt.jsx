import { useEffect, useState } from 'react';
import { Link, usePage } from '@inertiajs/react';
import { deviceHasPasskeys } from '../utils/passkeys';
import useAddPasskey from './useAddPasskey';
import { __, __x } from '../i18n';

// Home, after signing in with a password: offers a passkey once per user on this device.
export default function PasskeyPrompt({ offer }) {
    const { auth } = usePage().props;
    const key = `passkeyPromptClosed:${auth.user?.id}`;
    const [state, setState] = useState(null); // null | 'ask' | 'added'
    const form = useAddPasskey(() => setState('added'));

    useEffect(() => {
        if (!offer || localStorage.getItem(key)) return;
        let active = true;
        deviceHasPasskeys().then((ok) => { if (active && ok) setState('ask'); });
        return () => { active = false; };
    }, [offer, key]);

    if (!state) return null;

    const close = () => {
        localStorage.setItem(key, '1');
        setState(null);
    };

    return (
        <div className="mb-6 rounded-lg border border-blue-200 bg-blue-50 p-4">
            <div className="flex items-start gap-3">
                <span className="text-2xl leading-none" aria-hidden>🔑</span>
                <div className="min-w-0 flex-1 text-sm text-gray-800">
                    {state === 'ask' ? (
                        <>
                            <p className="font-semibold text-gray-900">{__('Sign in faster next time')}</p>
                            <p className="mt-1">{__('Add a passkey and sign in with Face ID, your fingerprint or the device PIN instead of a password.')}</p>
                            {form}
                        </>
                    ) : (
                        <>
                            <p className="font-semibold text-gray-900">{__('Passkey added')}</p>
                            <p className="mt-1">{__x('Next time tap “Sign in with a passkey”. You can remove it in :profile.', { profile: <Link href="/my-profile" className="text-blue-600 hover:underline">{__('My Profile')}</Link> })}</p>
                        </>
                    )}
                    <button type="button" onClick={close} className="mt-3 text-sm text-gray-500 underline hover:text-gray-700">
                        {state === 'ask' ? __('Not now') : __('Close')}
                    </button>
                </div>
            </div>
        </div>
    );
}
