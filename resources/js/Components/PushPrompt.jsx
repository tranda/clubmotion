import { useEffect, useRef, useState } from 'react';
import { usePage } from '@inertiajs/react';
import { __, __x } from '../i18n';

const SNOOZE_KEY = 'pushPromptSnoozedUntil';
const SNOOZE_DAYS = 14;

const isAndroid = () => /Android/i.test(navigator.userAgent);
// iPad in desktop mode reports itself as a Mac with a touch screen.
const isIOS = () => !isAndroid() && (/iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1));
const isStandalone = () => window.navigator.standalone === true || window.matchMedia?.('(display-mode: standalone)').matches;

// Home: a banner for members who don't get push notifications yet, with a button that asks the
// phone for permission, or steps for turning them on when the phone was told "Don't allow".
export default function PushPrompt() {
    const { onesignalAppId, auth, impersonating } = usePage().props;
    const [state, setState] = useState(null); // null | 'ios-browser' | 'ask' | 'denied'
    const [busy, setBusy] = useState(false);
    const os = useRef(null);

    useEffect(() => {
        if (!onesignalAppId || !auth?.user || impersonating) return;
        if (Number(localStorage.getItem(SNOOZE_KEY) || 0) > Date.now()) return;
        // Already gets push on another device (e.g. the app on the Home Screen, while this is a
        // browser tab opened from a WhatsApp link). Inside the installed app, trust what it says.
        if (auth.user.hasPush && !isStandalone()) return;

        // iPhone: push works only in the app added to the Home Screen, not in a Safari tab.
        if (isIOS() && !isStandalone()) {
            setState('ios-browser');
            return;
        }

        let active = true;
        let off = () => {};
        const setup = (OneSignal) => {
            if (!active) return; // left the page before the SDK was ready
            os.current = OneSignal;
            const check = () => {
                if (!OneSignal.Notifications.isPushSupported()) return setState(null);
                if (OneSignal.Notifications.permissionNative === 'denied') return setState('denied');
                setState(OneSignal.User.PushSubscription.optedIn ? null : 'ask');
            };
            check();
            OneSignal.Notifications.addEventListener('permissionChange', check);
            OneSignal.User.PushSubscription.addEventListener('change', check);
            off = () => {
                OneSignal.Notifications.removeEventListener('permissionChange', check);
                OneSignal.User.PushSubscription.removeEventListener('change', check);
            };
        };
        // Always through the queue, which runs once the SDK is fully started. window.OneSignal exists
        // a moment earlier, and until then it says "not subscribed" for everyone.
        window.OneSignalDeferred = window.OneSignalDeferred || [];
        window.OneSignalDeferred.push(setup);
        return () => { active = false; off(); };
    }, [onesignalAppId, auth?.user?.id, auth?.user?.hasPush, impersonating]);

    if (!state) return null;

    const snooze = () => {
        localStorage.setItem(SNOOZE_KEY, String(Date.now() + SNOOZE_DAYS * 86400000));
        setState(null);
    };

    // Called straight from the tap, so the phone shows its permission question.
    const turnOn = async () => {
        if (!os.current) return;
        setBusy(true);
        try {
            await os.current.User.PushSubscription.optIn();
        } finally {
            setBusy(false);
            if (os.current.Notifications.permissionNative === 'denied') setState('denied');
        }
    };

    return (
        <div className="mb-6 rounded-lg border border-amber-200 bg-amber-50 p-4">
            <div className="flex items-start gap-3">
                <span className="text-2xl leading-none" aria-hidden>🔔</span>
                <div className="min-w-0 flex-1 text-sm text-gray-800">
                    <p className="font-semibold text-gray-900">{__('Get notified about trainings, news and polls')}</p>

                    {state === 'ask' && (
                        <p className="mt-1">{__('You don\'t get notifications from the club yet.')}</p>
                    )}

                    {state === 'ios-browser' && (
                        <>
                        <p className="mt-1">{__('On iPhone notifications work only in the app on your Home Screen:')}</p>
                        <ol className="mt-1 list-decimal space-y-0.5 pl-5">
                            <li>{__x('In :safari tap Share (square with an arrow) → :add → Add.', { safari: <b>Safari</b>, add: <b>{__('Add to Home Screen')}</b> })}</li>
                            <li>{__('Open the app from the new icon, sign in and turn on notifications.')}</li>
                        </ol>
                        </>
                    )}

                    {state === 'denied' && (
                        <>
                            <p className="mt-1">{__('Notifications are blocked for this app. To turn them on:')}</p>
                            {isIOS() ? (
                                <p className="mt-1">{__x('Settings → Notifications → find this app (e.g. :app) → :allow.', { app: <b>ClubMotion</b>, allow: <b>{__('Allow Notifications')}</b> })}</p>
                            ) : isAndroid() ? (
                                <ul className="mt-1 list-disc space-y-0.5 pl-5">
                                    <li>{__x('Installed app: press and hold its icon → :info → :notifications → on.', { info: <b>{__('App info')}</b>, notifications: <b>{__('Notifications')}</b> })}</li>
                                    <li>{__x('In Chrome: tap the icon left of the address → :permissions → :notifications → Allow.', { permissions: <b>{__('Permissions')}</b>, notifications: <b>{__('Notifications')}</b> })}</li>
                                </ul>
                            ) : (
                                <p className="mt-1">{__x('Click the icon left of the address bar → :notifications → Allow, then reload the page.', { notifications: <b>{__('Notifications')}</b> })}</p>
                            )}
                        </>
                    )}

                    <div className="mt-3 flex flex-wrap items-center gap-3">
                        {state === 'ask' && (
                            <button
                                type="button"
                                onClick={turnOn}
                                disabled={busy}
                                className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
                            >
                                {busy ? __('Waiting…') : __('Turn on notifications')}
                            </button>
                        )}
                        <button type="button" onClick={snooze} className="text-sm text-gray-500 underline hover:text-gray-700">
                            {__('Not now')}
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
}
