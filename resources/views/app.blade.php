<!DOCTYPE html>
<html lang="{{ str_replace('_', '-', app()->getLocale()) }}" translate="no" class="notranslate">
    <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1">
        {{-- No automatic translation by the browser: the app has its own language choice, and translated pages break React --}}
        <meta name="google" content="notranslate">
        <meta name="csrf-token" content="{{ csrf_token() }}">

        <title inertia>{{ config('app.name', 'Laravel') }}</title>

        <!-- Favicon -->
        <link rel="icon" type="image/png" sizes="32x32" href="/favicon-32.png">
        <link rel="icon" type="image/png" sizes="16x16" href="/favicon-16.png">
        <link rel="shortcut icon" href="/favicon.png">

        {{-- Montserrat (motion.rs brand font) - used by the member card --}}
        <link rel="preconnect" href="https://fonts.googleapis.com">
        <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
        <link href="https://fonts.googleapis.com/css2?family=Montserrat:wght@500;600;700;800&display=swap" rel="stylesheet">

        {{-- OneSignal Web Push SDK (only when configured) --}}
        @if (config('services.onesignal.app_id'))
            <script src="https://cdn.onesignal.com/sdks/web/v16/OneSignalSDK.page.js" defer></script>
            <script>
                window.OneSignalDeferred = window.OneSignalDeferred || [];
                OneSignalDeferred.push(async function (OneSignal) {
                    await OneSignal.init({
                        appId: @json(config('services.onesignal.app_id')),
                        notifyButton: { enable: false },
                    });
                });
            </script>
        @endif

        {{-- Translations for resources/js/i18n.js; must load before the app bundle --}}
        @if (app()->getLocale() !== 'en')
            <script src="/i18n/{{ app()->getLocale() }}?v={{ @filemtime(lang_path(app()->getLocale() . '.json')) }}"></script>
        @endif

        <!-- Scripts -->
        @viteReactRefresh
        @vite(['resources/js/app.jsx', "resources/js/Pages/{$page['component']}.jsx"])
        @inertiaHead
    </head>
    <body class="font-sans antialiased">
        @inertia
    </body>
</html>
