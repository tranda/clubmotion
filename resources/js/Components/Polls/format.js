export function pollTime(iso) {
    if (!iso) return '';
    return new Date(iso).toLocaleString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
}

export function pollStatus(p) {
    if (p.open) return p.closes_at ? `Open until ${pollTime(p.closes_at)}` : 'Open';
    return p.closed_on ? `Closed ${pollTime(p.closed_on)}` : 'Closed';
}
