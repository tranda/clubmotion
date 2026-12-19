import { router } from '@inertiajs/react';
import { LOCALES, locale } from '../i18n';

// EN | SR. The choice is saved on the server; app.jsx then reloads the page in the new language.
export default function LanguageSwitch({ className = '' }) {
    return (
        <div className={`flex justify-center gap-1 ${className}`}>
            {Object.entries(LOCALES).map(([code, name]) => (
                <button
                    key={code}
                    type="button"
                    lang={code}
                    aria-pressed={code === locale}
                    onClick={() => code !== locale && router.post('/locale', { locale: code }, { preserveScroll: true })}
                    className={`rounded-lg px-3 py-1.5 text-sm transition-colors ${
                        code === locale ? 'bg-blue-100 font-semibold text-blue-800' : 'text-gray-600 hover:bg-gray-100'
                    }`}
                >
                    {name}
                </button>
            ))}
        </div>
    );
}
