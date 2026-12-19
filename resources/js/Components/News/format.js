import { dateLocale } from '../../i18n';

export function newsDate(iso) {
    if (!iso) return '';
    return new Date(iso).toLocaleDateString(dateLocale, { day: 'numeric', month: 'short', year: 'numeric' });
}
