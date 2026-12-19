import { router, useForm } from '@inertiajs/react';
import { useState } from 'react';
import Layout from '../../Components/Layout';
import ConfirmModal from '../../Components/ConfirmModal';
import { formatBytes } from '../../Components/Notes/uploadNoteFile';
import { __, __x } from '../../i18n';

const inputClass = 'w-full px-3 py-2 border border-gray-300 rounded-md bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent';

const EXT_STYLE = {
    PDF: 'bg-red-100 text-red-700',
    DOC: 'bg-blue-100 text-blue-700',
    DOCX: 'bg-blue-100 text-blue-700',
    ODT: 'bg-blue-100 text-blue-700',
    XLS: 'bg-green-100 text-green-700',
    XLSX: 'bg-green-100 text-green-700',
    ODS: 'bg-green-100 text-green-700',
};

// Add or edit a document (title, description, file).
function DocumentForm({ doc, maxBytes, onClose }) {
    const isNew = !doc;
    const { data, setData, post, processing, errors, progress, setError } = useForm({
        title: doc?.title ?? '',
        description: doc?.description ?? '',
        file: null,
    });

    const pickFile = (file) => {
        if (file && maxBytes && file.size > maxBytes) {
            setError('file', __(':file is :size; files can be up to :max.', { file: file.name, size: formatBytes(file.size), max: formatBytes(maxBytes) }));
            setData('file', null);
            return;
        }
        setData((d) => ({ ...d, file, title: d.title || (file ? file.name.replace(/\.[^.]+$/, '').replace(/[-_]+/g, ' ') : '') }));
    };

    const submit = (e) => {
        e.preventDefault();
        post(isNew ? '/documents' : `/documents/${doc.id}`, {
            forceFormData: true,
            preserveScroll: true,
            onSuccess: onClose,
        });
    };

    return (
        <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4" onClick={onClose}>
            <form onSubmit={submit} onClick={(e) => e.stopPropagation()} className="bg-white rounded-lg shadow-xl w-full max-w-lg p-5 space-y-4">
                <h2 className="text-lg font-semibold text-gray-900">{isNew ? __('Add document') : __('Edit document')}</h2>
                <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">{__('File')}</label>
                    {!isNew && !data.file && <p className="text-sm text-gray-600 mb-1">{__('Now: :file', { file: doc.name })}</p>}
                    <input
                        type="file"
                        accept=".pdf,.doc,.docx,.xls,.xlsx,.odt,.ods,.txt,.jpg,.jpeg,.png"
                        onChange={(e) => pickFile(e.target.files?.[0] ?? null)}
                        className="block w-full text-sm text-gray-700 file:mr-3 file:px-3 file:py-1.5 file:rounded-md file:border-0 file:bg-gray-100 file:text-gray-700 hover:file:bg-gray-200"
                    />
                    <p className="mt-1 text-xs text-gray-500">
                        {isNew ? '' : `${__('Pick a file only to replace it.')} `}{maxBytes ? __('PDF, Word, Excel, text or picture, up to :max.', { max: formatBytes(maxBytes) }) : __('PDF, Word, Excel, text or picture.')}
                    </p>
                    {errors.file && <p className="mt-1 text-sm text-red-600">{errors.file}</p>}
                </div>
                <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">{__('Title')}</label>
                    <input value={data.title} onChange={(e) => setData('title', e.target.value)} maxLength={200} className={inputClass} />
                    {errors.title && <p className="mt-1 text-sm text-red-600">{errors.title}</p>}
                </div>
                <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">{__('Description')} <span className="font-normal text-gray-400">{__('(optional)')}</span></label>
                    <textarea rows={2} value={data.description} onChange={(e) => setData('description', e.target.value)} maxLength={1000} className={inputClass} placeholder={__('E.g. who fills it in and where to hand it in')} />
                    {errors.description && <p className="mt-1 text-sm text-red-600">{errors.description}</p>}
                </div>
                {progress && <div className="h-1.5 bg-gray-100 rounded"><div className="h-1.5 bg-blue-500 rounded" style={{ width: `${progress.percentage}%` }} /></div>}
                <div className="flex justify-end gap-2">
                    <button type="button" onClick={onClose} className="px-4 py-2 text-sm bg-gray-100 rounded-md hover:bg-gray-200">{__('Cancel')}</button>
                    <button type="submit" disabled={processing || (isNew && !data.file)} className="px-4 py-2 text-sm bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:bg-gray-400">
                        {processing ? __('Saving…') : __('Save')}
                    </button>
                </div>
            </form>
        </div>
    );
}

export default function DocumentsIndex({ documents = [], canEdit = false, notReady = false, maxBytes }) {
    const [editing, setEditing] = useState(null); // null | 'new' | document
    const [deleting, setDeleting] = useState(null);

    const move = (doc, direction) => router.post(`/documents/${doc.id}/move`, { direction }, { preserveScroll: true });
    const iconButton = 'p-1.5 rounded text-gray-500 hover:bg-gray-100 hover:text-gray-800 disabled:opacity-30 disabled:hover:bg-transparent';

    return (
        <Layout>
            <div className="py-4 max-w-3xl mx-auto">
                <div className="flex items-center justify-between gap-3 mb-4">
                    <h1 className="text-2xl font-bold text-gray-800">{__('Documents')}</h1>
                    {canEdit && (
                        <button type="button" onClick={() => setEditing('new')} className="px-4 py-2 text-sm bg-blue-600 text-white rounded-lg hover:bg-blue-700">
                            {__('+ Add document')}
                        </button>
                    )}
                </div>

                {notReady && (
                    <div className="mb-4 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
                        {__('Documents need a database update: Settings → App settings → Database updates.')}
                    </div>
                )}

                <ul className="bg-white rounded-lg shadow divide-y divide-gray-100">
                    {documents.map((d, i) => (
                        <li key={d.id} className="flex items-center gap-3 p-4">
                            <span className={`shrink-0 w-12 text-center text-xs font-bold py-2 rounded ${EXT_STYLE[d.ext] || 'bg-gray-100 text-gray-700'}`}>{d.ext || 'FILE'}</span>
                            <div className="min-w-0 flex-1">
                                <a href={d.url} target={d.inline ? '_blank' : undefined} rel="noopener" className="font-medium text-gray-900 hover:text-blue-700 hover:underline">
                                    {d.title}
                                </a>
                                {d.description && <p className="text-sm text-gray-600">{d.description}</p>}
                                <p className="text-xs text-gray-400">{formatBytes(d.size)}</p>
                            </div>
                            <div className="shrink-0 flex items-center gap-1">
                                <a href={`${d.url}?download=1`} className="px-3 py-1.5 text-sm text-blue-700 bg-blue-50 rounded-md hover:bg-blue-100">{__('Download')}</a>
                                {canEdit && (
                                    <>
                                        <button type="button" title={__('Move up')} aria-label={__('Move up')} disabled={i === 0} onClick={() => move(d, 'up')} className={iconButton}>↑</button>
                                        <button type="button" title={__('Move down')} aria-label={__('Move down')} disabled={i === documents.length - 1} onClick={() => move(d, 'down')} className={iconButton}>↓</button>
                                        <button type="button" onClick={() => setEditing(d)} className="px-2 py-1.5 text-sm text-gray-700 rounded hover:bg-gray-100">{__('Edit')}</button>
                                        <button type="button" onClick={() => setDeleting(d)} className="px-2 py-1.5 text-sm text-red-700 rounded hover:bg-red-50">{__('Delete')}</button>
                                    </>
                                )}
                            </div>
                        </li>
                    ))}
                    {!notReady && documents.length === 0 && <li className="p-6 text-center text-gray-500">{__('No documents yet.')}</li>}
                </ul>
            </div>

            {editing && (
                <DocumentForm doc={editing === 'new' ? null : editing} maxBytes={maxBytes} onClose={() => setEditing(null)} />
            )}
            <ConfirmModal
                open={!!deleting}
                title={__('Delete document?')}
                danger
                confirmLabel={__('Delete')}
                message={__x('Delete :document? The file is removed and can\'t be restored.', { document: <span className="font-semibold">"{deleting?.title}"</span> })}
                onConfirm={() => { const d = deleting; setDeleting(null); router.delete(`/documents/${d.id}`, { preserveScroll: true }); }}
                onCancel={() => setDeleting(null)}
            />
        </Layout>
    );
}
