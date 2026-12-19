import { useMemo, useState } from 'react';
import { Link } from '@inertiajs/react';
import Layout from '../../Components/Layout';
import { __ } from '../../i18n';

const initials = (name) => name.split(/\s+/).filter(Boolean).slice(0, 2).map((p) => p[0]).join('').toUpperCase();

// Members directory: active members who agreed to share their photo, phone and email.
export default function DirectoryIndex({ ready, members = [], me }) {
    const [query, setQuery] = useState('');

    const shown = useMemo(() => {
        const q = query.trim().toLowerCase();
        if (!q) return members;
        return members.filter((m) => [m.name, m.phone, m.email, m.category].some((v) => v && v.toLowerCase().includes(q)));
    }, [members, query]);

    return (
        <Layout>
            <div className="max-w-5xl mx-auto py-6 space-y-4">
                <div>
                    <h1 className="text-2xl font-bold text-gray-900">{__('Members directory')}</h1>
                    <p className="text-sm text-gray-600">{__('Members who agreed to share their contact details with the club.')}</p>
                </div>

                {!ready && (
                    <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4 text-sm text-yellow-800">
                        {__('The directory needs a database update first (Settings → App settings → Database updates).')}
                    </div>
                )}

                {ready && me && (
                    <div className={`rounded-lg border px-4 py-3 text-sm ${me.listed ? 'bg-green-50 border-green-200 text-green-800' : 'bg-blue-50 border-blue-200 text-blue-800'}`}>
                        {me.listed ? __('You are listed here.') : __('You are not listed here.')}{' '}
                        <Link href="/my-profile" className="font-medium underline">
                            {me.listed ? __('Change on My Profile') : __('Add yourself on My Profile')}
                        </Link>
                    </div>
                )}

                {ready && members.length > 0 && (
                    <input
                        type="search"
                        value={query}
                        onChange={(e) => setQuery(e.target.value)}
                        placeholder={__('Search by name, phone, email…')}
                        className="w-full px-3 py-2 border border-gray-300 rounded-md bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                )}

                {ready && members.length === 0 && (
                    <div className="bg-white rounded-lg shadow p-6 text-center text-gray-500">{__('Nobody has joined the directory yet.')}</div>
                )}
                {ready && members.length > 0 && shown.length === 0 && (
                    <div className="bg-white rounded-lg shadow p-6 text-center text-gray-500">{__('No member matches “:query”.', { query })}</div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                    {shown.map((m) => (
                        <div key={m.id} className="flex items-center gap-3 bg-white rounded-lg shadow p-3">
                            {m.image ? (
                                <img src={`/storage/${m.image}`} alt="" className="w-14 h-14 rounded-full object-cover shrink-0" />
                            ) : (
                                <div className="w-14 h-14 rounded-full bg-blue-100 text-blue-700 font-semibold flex items-center justify-center shrink-0">
                                    {initials(m.name)}
                                </div>
                            )}
                            <div className="min-w-0">
                                <div className="font-semibold text-gray-900 truncate">{m.name}</div>
                                {m.category && <div className="text-xs text-gray-500">{m.category}</div>}
                                {m.phone && <a href={`tel:${m.phone}`} className="block text-sm text-blue-600 hover:text-blue-800">{m.phone}</a>}
                                {m.email && <a href={`mailto:${m.email}`} className="block text-sm text-blue-600 hover:text-blue-800 truncate">{m.email}</a>}
                            </div>
                        </div>
                    ))}
                </div>
            </div>
        </Layout>
    );
}
