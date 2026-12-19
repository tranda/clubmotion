import { Link, router, useForm } from '@inertiajs/react';
import { useState } from 'react';
import Layout from '../../Components/Layout';
import ConfirmModal from '../../Components/ConfirmModal';
import { __, __x, __n } from '../../i18n';

export default function LedgerImport({ recentBatches }) {
    const [confirmWipe, setConfirmWipe] = useState(null);
    const wipeBatch = (b) => setConfirmWipe(b);
    const confirmWipeSubmit = () => {
        if (!confirmWipe) return;
        const id = confirmWipe.id;
        setConfirmWipe(null);
        router.delete(`/ledger/import/${id}/wipe`);
    };
    const form = useForm({
        xlsx_file: null,
        default_year: new Date().getFullYear(),
    });

    const submit = (e) => {
        e.preventDefault();
        form.post('/ledger/import', { forceFormData: true });
    };

    return (
        <Layout>
            <div className="py-4 max-w-3xl mx-auto">
                <div className="mb-4 flex justify-between items-center">
                    <h1 className="text-2xl font-bold text-gray-800">{__('Import ledger')}</h1>
                </div>

                <div className="bg-blue-50 border border-blue-200 rounded-lg p-3 text-sm text-blue-900 mb-4">
                    {__x('In Google Sheets: :menu. Then upload the file here. All 12 tabs are read in one pass.', { menu: <strong>File → Download → Microsoft Excel (.xlsx)</strong> })}
                </div>

                <form onSubmit={submit} className="bg-white rounded-lg shadow p-4 mb-6">
                    <div className="mb-3">
                        <label className="block text-xs text-gray-600 mb-1">{__('XLSX / ODS file')}</label>
                        <input
                            type="file"
                            accept=".xlsx,.ods,.xls"
                            required
                            onChange={(e) => form.setData('xlsx_file', e.target.files[0] ?? null)}
                            className="w-full text-sm"
                        />
                        <p className="mt-1 text-xs text-gray-500">{__('Up to 20 MB. Tab names are used as month labels.')}</p>
                    </div>
                    <div className="mb-3">
                        <label className="block text-xs text-gray-600 mb-1">{__('Fallback year (used if a tab name has no year)')}</label>
                        <input
                            type="number"
                            min="2000"
                            max="2100"
                            value={form.data.default_year}
                            onChange={(e) => form.setData('default_year', e.target.value)}
                            className="w-32 px-3 py-2 border border-gray-300 rounded-lg"
                        />
                    </div>
                    {Object.keys(form.errors).length > 0 && (
                        <div className="mb-3 p-2 bg-red-50 border border-red-200 rounded text-xs text-red-700">
                            {Object.values(form.errors).map((err, i) => <div key={i}>{err}</div>)}
                        </div>
                    )}
                    <button type="submit" disabled={form.processing} className="px-4 py-2 bg-blue-600 text-white rounded-lg disabled:opacity-50">
                        {form.processing ? __('Reading…') : __('Read & review')}
                    </button>
                </form>

                {recentBatches.length > 0 && (
                    <>
                        <h2 className="text-sm font-semibold text-gray-600 mb-2">{__('Recent imports')}</h2>
                        <div className="bg-white rounded-lg shadow overflow-x-auto">
                            <table className="min-w-full text-sm">
                                <thead>
                                    <tr className="bg-gray-50 text-gray-600 uppercase text-xs">
                                        <th className="px-3 py-2 text-left">{__('When')}</th>
                                        <th className="px-3 py-2 text-left">{__('Status')}</th>
                                        <th className="px-3 py-2 text-left">{__('Source')}</th>
                                        <th className="px-3 py-2 text-right">{__('Action')}</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {recentBatches.map((b) => (
                                        <tr key={b.id} className="border-t border-gray-100">
                                            <td className="px-3 py-2 whitespace-nowrap">{b.created_at?.replace('T', ' ').slice(0, 16)}</td>
                                            <td className="px-3 py-2">{{ staging: __('Staging [import]'), committed: __('Committed [import]'), cancelled: __('Cancelled [import]') }[b.status] || b.status}</td>
                                            <td className="px-3 py-2 truncate max-w-md">{b.source_url}</td>
                                            <td className="px-3 py-2 text-right whitespace-nowrap">
                                                {b.status === 'staging' && (
                                                    <Link href={`/ledger/import/${b.id}`} className="text-blue-600 hover:underline text-xs mr-2">{__('Resume review →')}</Link>
                                                )}
                                                <button
                                                    type="button"
                                                    onClick={() => wipeBatch(b)}
                                                    className="text-xs px-2 py-1 bg-red-50 text-red-700 rounded hover:bg-red-100"
                                                    title={__('Permanently delete this batch (and any entries it created)')}
                                                >
                                                    {__('Wipe')}
                                                </button>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </>
                )}
            </div>

            <ConfirmModal
                open={!!confirmWipe}
                title={__('Wipe import batch?')}
                danger
                confirmLabel={__('Wipe')}
                message={confirmWipe && (() => {
                    const n = Number(confirmWipe.entry_count ?? 0);
                    return n > 0
                        ? __n('Permanently delete batch #:id and the :count ledger entry it created? This cannot be undone.|Permanently delete batch #:id and the :count ledger entries it created? This cannot be undone.', n, { id: confirmWipe.id })
                        : __('Permanently delete batch #:id? This cannot be undone.', { id: confirmWipe.id });
                })()}
                onConfirm={confirmWipeSubmit}
                onCancel={() => setConfirmWipe(null)}
            />
        </Layout>
    );
}
