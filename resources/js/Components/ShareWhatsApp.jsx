import { __ } from '../i18n';

// Opens WhatsApp (app on phones, WhatsApp Web on computers) with a ready message;
// the user picks the group or chat and sends it. Works with any WhatsApp account.
export default function ShareWhatsApp({ text, label = __('Share on WhatsApp'), className = '' }) {
    return (
        <a
            href={`https://wa.me/?text=${encodeURIComponent(text)}`}
            target="_blank"
            rel="noopener noreferrer"
            className={`inline-flex items-center gap-1.5 rounded-lg bg-green-50 px-3 py-1.5 text-sm font-medium text-green-800 hover:bg-green-100 ${className}`}
        >
            <svg className="w-4 h-4" fill="none" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
                <path d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
            </svg>
            {label}
        </a>
    );
}

// Full link to a page of this app, for messages.
export function appUrl(path) {
    return `${window.location.origin}${path}`;
}
