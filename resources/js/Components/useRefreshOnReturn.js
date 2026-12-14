import { useEffect } from 'react';
import { router } from '@inertiajs/react';

// The app installed on a phone's home screen resumes the old page and has no pull-to-refresh:
// reload these props when the app comes back to the screen, when a push arrives, and every 30 s while it is open.
export default function useRefreshOnReturn(only, everyMs = 30000) {
    const key = only.join(',');
    useEffect(() => {
        let last = Date.now();
        const refresh = (e) => {
            const fromPush = e?.type === 'clubmotion:push';
            if (document.visibilityState !== 'visible' || (!fromPush && Date.now() - last < 5000)) return;
            last = Date.now();
            router.reload({ only: key.split(',') });
        };
        const onShow = (e) => { if (e.persisted) refresh(); };
        document.addEventListener('visibilitychange', refresh);
        window.addEventListener('focus', refresh);
        window.addEventListener('pageshow', onShow);
        window.addEventListener('clubmotion:push', refresh);
        const timer = setInterval(() => refresh(), everyMs);
        return () => {
            document.removeEventListener('visibilitychange', refresh);
            window.removeEventListener('focus', refresh);
            window.removeEventListener('pageshow', onShow);
            window.removeEventListener('clubmotion:push', refresh);
            clearInterval(timer);
        };
    }, [key, everyMs]);
}
