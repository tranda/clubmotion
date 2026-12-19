// Translations. The English text is the key, so a missing translation shows in English.
// The dictionary (lang/{locale}.json, shared with Laravel's __()) is loaded by a <script> in
// app.blade.php before this bundle, so __() also works in module-level constants.
// Text that users typed in (categories, news, names…) is never translated.
const loaded = window.__i18n || { locale: 'en', messages: {} };

export const LOCALES = { en: 'English', sr: 'Srpski' };
export const locale = loaded.locale;
export const dateLocale = { en: 'en-GB', sr: 'sr-Latn-RS' }[locale] || 'en-GB';

// For amounts: 2.500 in Serbian; in English each page keeps the format it had.
export const numberLocale = (english) => (locale === 'sr' ? 'sr-Latn-RS' : english);

// A key may end with a note for the translator, which is never shown: 'Open [poll]'.
const translate = (key) => loaded.messages[key] ?? key.replace(/ \[[a-z ]+\]$/, '');
const fill = (text, params) => text.replace(/:([a-z_]+)/g, (m, name) => (name in params ? params[name] : m));

// __('Hello :name', { name })
export function __(key, params) {
    return params ? fill(translate(key), params) : translate(key);
}

// Like __, but the values may be React elements: __x('Delete :name?', { name: <b>…</b> })
export function __x(key, params) {
    return translate(key).split(/(:[a-z_]+)/).map((part, i) => {
        const name = part.slice(1);
        if (part[0] !== ':' || !(name in params)) return part;
        const value = params[name];
        return value && typeof value === 'object' && 'props' in value ? { ...value, key: i } : value;
    });
}

// Plural: __n(':count night|:count nights', n). Serbian has three forms (1, 2–4, 5+).
export function __n(key, count, params = {}) {
    const forms = translate(key).split('|');
    const serbian = locale === 'sr' && loaded.messages[key] !== undefined;
    return fill(forms[Math.min(pluralIndex(count, serbian), forms.length - 1)], { count, ...params });
}

// The built-in session types come from the database; types added by the club stay as typed.
export const sessionTypeName = (name) => (['Training', 'Competition', 'Other'].includes(name) ? __(name) : name);

function pluralIndex(n, serbian) {
    if (!serbian) return n === 1 ? 0 : 1;
    const d = n % 10;
    const h = n % 100;
    if (d === 1 && h !== 11) return 0;
    return d >= 2 && d <= 4 && (h < 12 || h > 14) ? 1 : 2;
}
