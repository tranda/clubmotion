import { router, useForm } from '@inertiajs/react';
import { useState } from 'react';
import Layout from '../../Components/Layout';
import ConfirmModal from '../../Components/ConfirmModal';
import { __, __x } from '../../i18n';

export default function LedgerCategories({ categories }) {
    const [editing, setEditing] = useState(null);
    const [confirmDelete, setConfirmDelete] = useState(null);
    const form = useForm({ name: '', kind: 'both', is_active: true, sort_order: 0 });

    const startEdit = (cat) => {
        setEditing(cat);
        form.setData({
            name: cat.name,
            kind: cat.kind,
            is_active: !!cat.is_active,
            sort_order: cat.sort_order ?? 0,
        });
    };

    const cancel = () => {
        setEditing(null);
        form.reset();
    };

    const submit = (e) => {
        e.preventDefault();
        if (editing) {
            form.put(`/ledger/categories/${editing.id}`, {
                preserveScroll: true,
                onSuccess: cancel,
            });
        } else {
            form.post('/ledger/categories', {
                preserveScroll: true,
                onSuccess: () => form.reset(),
            });
        }
    };

    const remove = (cat) => setConfirmDelete(cat);

    const confirmRemove = () => {
        if (!confirmDelete) return;
        const id = confirmDelete.id;
        setConfirmDelete(null);
        router.delete(`/ledger/categories/${id}`, { preserveScroll: true });
    };

    return (
        <Layout>
            <div className="py-4 max-w-3xl mx-auto">
                <div className="mb-4 flex justify-between items-center">
                    <h1 className="text-2xl font-bold text-gray-800">{__('Ledger categories')}</h1>
                </div>

                <form onSubmit={submit} className="bg-white rounded-lg shadow p-4 mb-4">
                    <h2 className="text-sm font-semibold text-gray-600 mb-3">{editing ? __('Edit ":name"', { name: editing.name }) : __('Add category')}</h2>
                    <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
                        <div className="md:col-span-2">
                            <label className="block text-xs text-gray-600 mb-1">{__('Name [thing]')}</label>
                            <input
                                type="text"
                                required
                                value={form.data.name}
                                onChange={(e) => form.setData('name', e.target.value)}
                                className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                            />
                        </div>
                        <div>
                            <label className="block text-xs text-gray-600 mb-1">{__('Kind')}</label>
                            <select
                                value={form.data.kind}
                                onChange={(e) => form.setData('kind', e.target.value)}
                                className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                            >
                                <option value="both">{__('Both')}</option>
                                <option value="income">{__('Income')}</option>
                                <option value="expense">{__('Expense')}</option>
                            </select>
                        </div>
                        <div>
                            <label className="block text-xs text-gray-600 mb-1">{__('Sort order')}</label>
                            <input
                                type="number"
                                value={form.data.sort_order}
                                onChange={(e) => form.setData('sort_order', e.target.value)}
                                className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                            />
                        </div>
                    </div>
                    <div className="mt-3 flex items-center gap-3">
                        <label className="flex items-center gap-2 text-sm">
                            <input
                                type="checkbox"
                                checked={!!form.data.is_active}
                                onChange={(e) => form.setData('is_active', e.target.checked)}
                            />
                            {__('Active [category]')}
                        </label>
                        <div className="flex-1"></div>
                        {editing && (
                            <button type="button" onClick={cancel} className="px-3 py-2 text-sm bg-gray-100 rounded-lg">{__('Cancel')}</button>
                        )}
                        <button type="submit" disabled={form.processing} className="px-4 py-2 text-sm bg-blue-600 text-white rounded-lg">
                            {editing ? __('Save') : __('Add')}
                        </button>
                    </div>
                    {Object.keys(form.errors).length > 0 && (
                        <div className="mt-3 p-2 bg-red-50 border border-red-200 rounded text-xs text-red-700">
                            {Object.values(form.errors).map((err, i) => <div key={i}>{err}</div>)}
                        </div>
                    )}
                </form>

                <div className="bg-white rounded-lg shadow overflow-x-auto">
                    <table className="min-w-full text-sm">
                        <thead>
                            <tr className="bg-gray-50 text-gray-600 uppercase text-xs">
                                <th className="px-3 py-2 text-left">{__('Name [thing]')}</th>
                                <th className="px-3 py-2 text-left">{__('Kind')}</th>
                                <th className="px-3 py-2 text-right">{__('Entries')}</th>
                                <th className="px-3 py-2 text-right">{__('Sort')}</th>
                                <th className="px-3 py-2 text-left">{__('Active [category]')}</th>
                                <th className="px-3 py-2 text-right">{__('Actions')}</th>
                            </tr>
                        </thead>
                        <tbody>
                            {categories.length === 0 && (
                                <tr><td colSpan="6" className="px-3 py-6 text-center text-gray-400">{__('No categories yet.')}</td></tr>
                            )}
                            {categories.map((c) => (
                                <tr key={c.id} className="border-t border-gray-100 hover:bg-gray-50">
                                    <td className="px-3 py-2">{c.name}</td>
                                    <td className="px-3 py-2">{{ income: __('Income'), expense: __('Expense'), both: __('Both') }[c.kind] || c.kind}</td>
                                    <td className="px-3 py-2 text-right">{c.entries_count ?? 0}</td>
                                    <td className="px-3 py-2 text-right">{c.sort_order}</td>
                                    <td className="px-3 py-2">{c.is_active ? __('Yes') : __('No')}</td>
                                    <td className="px-3 py-2 text-right whitespace-nowrap">
                                        <button onClick={() => startEdit(c)} className="px-2 py-1 text-xs bg-gray-100 rounded hover:bg-gray-200 mr-1">{__('Edit')}</button>
                                        <button onClick={() => remove(c)} className="px-2 py-1 text-xs bg-red-50 text-red-700 rounded hover:bg-red-100">{__('Delete')}</button>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </div>

            <ConfirmModal
                open={!!confirmDelete}
                title={__('Delete category?')}
                danger
                confirmLabel={__('Delete')}
                message={confirmDelete && (
                    __x('Delete category ":name"? Existing entries will keep their reference (just lose the category link).', { name: <span className="font-semibold">{confirmDelete.name}</span> })
                )}
                onConfirm={confirmRemove}
                onCancel={() => setConfirmDelete(null)}
            />
        </Layout>
    );
}
