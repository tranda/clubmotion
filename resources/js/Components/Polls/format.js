import { __, dateLocale } from '../../i18n';

export function pollTime(iso) {
    if (!iso) return '';
    return new Date(iso).toLocaleString(dateLocale, { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
}

export function pollStatus(p) {
    if (p.open) return p.closes_at ? __('Open until :time', { time: pollTime(p.closes_at) }) : __('Open [poll]');
    return p.closed_on ? __('Closed :time', { time: pollTime(p.closed_on) }) : __('Closed [poll]');
}
