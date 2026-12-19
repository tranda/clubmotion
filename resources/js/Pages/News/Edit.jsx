import { Link, router } from '@inertiajs/react';
import { useEffect, useRef, useState } from 'react';
import Layout from '../../Components/Layout';
import ConfirmModal from '../../Components/ConfirmModal';
import RichTextEditor from '../../Components/Notes/RichTextEditor';
import { __, __x } from '../../i18n';

// Admin: write or edit a news post. Saved as a draft or published right away.
export default function NewsEdit({ post, pushAvailable = false, maxImageBytes }) {
    const isNew = !post;
    const wasPublished = !!post?.published;
    const [title, setTitle] = useState(post?.title ?? '');
    const [notify, setNotify] = useState(true);
    const [errors, setErrors] = useState({});
    const [messages, setMessages] = useState([]);
    const [dirty, setDirty] = useState(false);
    const [saving, setSaving] = useState(false);
    const [confirm, setConfirm] = useState(null); // 'delete' | 'unpublish'
    const [leaveTo, setLeaveTo] = useState(null);
    const editorRef = useRef(null);
    const skipGuard = useRef(false);

    // Warn before leaving with unsaved changes.
    useEffect(() => {
        if (!dirty) return;
        const onBeforeUnload = (e) => { e.preventDefault(); e.returnValue = ''; };
        window.addEventListener('beforeunload', onBeforeUnload);
        const removeInertia = router.on('before', (event) => {
            if (skipGuard.current) return;
            const visit = event.detail.visit;
            if (visit.method !== 'get') return;
            event.preventDefault();
            setLeaveTo(visit.url.href);
        });
        return () => { window.removeEventListener('beforeunload', onBeforeUnload); removeInertia(); };
    }, [dirty]);

    const save = (published) => {
        if (saving) return;
        if (!title.trim()) {
            setErrors({ title: __('Write a title.') });
            return;
        }
        const editor = editorRef.current;
        const empty = !editor || editor.isEmpty;
        const data = {
            title: title.trim(),
            body: empty ? '' : JSON.stringify(editor.getJSON()),
            body_text: empty ? '' : editor.getText({ blockSeparator: '\n' }),
            published,
            notify: published && !wasPublished && pushAvailable && notify,
        };
        const options = {
            preserveScroll: true,
            onStart: () => { setSaving(true); skipGuard.current = true; },
            onSuccess: () => setDirty(false),
            onError: (errs) => setErrors(errs),
            onFinish: () => { setSaving(false); skipGuard.current = false; },
        };
        if (isNew) router.post('/news', data, options);
        else router.put(`/news/${post.id}`, data, options);
    };

    const doDelete = () => {
        skipGuard.current = true;
        router.delete(`/news/${post.id}`, { onFinish: () => (skipGuard.current = false) });
    };

    const button = 'px-4 py-2 text-sm rounded-lg disabled:opacity-60';

    return (
        <Layout>
            <div className="py-4 max-w-3xl mx-auto">
                <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                    <Link href={isNew ? '/news' : `/news/${post.id}`} className="text-sm text-blue-600 hover:underline">{__('← Back')}</Link>
                    <div className="flex flex-wrap items-center gap-2">
                        {dirty && <span className="text-xs text-amber-700">{__('Unsaved changes')}</span>}
                        {!isNew && (
                            <button type="button" onClick={() => setConfirm('delete')} className={`${button} text-red-700 bg-red-50 hover:bg-red-100`}>
                                {__('Delete')}
                            </button>
                        )}
                        {wasPublished ? (
                            <>
                                <button type="button" onClick={() => setConfirm('unpublish')} disabled={saving} className={`${button} bg-gray-100 hover:bg-gray-200`}>
                                    {__('Unpublish')}
                                </button>
                                <button type="button" onClick={() => save(true)} disabled={saving} className={`${button} bg-blue-600 text-white hover:bg-blue-700`}>
                                    {saving ? __('Saving…') : __('Save')}
                                </button>
                            </>
                        ) : (
                            <>
                                <button type="button" onClick={() => save(false)} disabled={saving} className={`${button} bg-gray-100 hover:bg-gray-200`}>
                                    {__('Save draft')}
                                </button>
                                <button type="button" onClick={() => save(true)} disabled={saving} className={`${button} bg-blue-600 text-white hover:bg-blue-700`}>
                                    {saving ? __('Saving…') : __('Publish')}
                                </button>
                            </>
                        )}
                    </div>
                </div>

                {messages.length > 0 && (
                    <div className="mb-3 bg-yellow-50 border border-yellow-200 rounded-lg p-3 text-sm text-yellow-900 flex justify-between gap-2">
                        <ul className="list-disc pl-5 space-y-0.5">{messages.map((m, i) => <li key={i}>{m}</li>)}</ul>
                        <button type="button" onClick={() => setMessages([])} className="text-yellow-800 hover:underline self-start">{__('Dismiss')}</button>
                    </div>
                )}

                <div className="bg-white rounded-lg shadow p-4 space-y-4">
                    <div>
                        <input
                            type="text"
                            value={title}
                            onChange={(e) => { setTitle(e.target.value); setDirty(true); }}
                            placeholder={__('Title')}
                            maxLength={200}
                            aria-label={__('Title')}
                            className="w-full text-xl font-semibold px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-200"
                        />
                        {errors.title && <p className="text-xs text-red-600 mt-1">{errors.title}</p>}
                    </div>

                    <RichTextEditor
                        key={post?.id ?? 'new'}
                        content={post?.body ? JSON.parse(post.body) : ''}
                        uploadUrl="/news/files"
                        maxImageBytes={maxImageBytes}
                        placeholder={__('Write the news… Paste or drop pictures.')}
                        onReady={(ed) => (editorRef.current = ed)}
                        onChange={(ed) => { editorRef.current = ed; setDirty(true); }}
                        onError={(m) => setMessages((list) => [...list, m])}
                    />
                    {errors.body && <p className="text-xs text-red-600">{errors.body}</p>}

                    {!wasPublished && (
                        post?.notified ? (
                            <p className="text-xs text-gray-500">{__('Members already got a notification about this news. Publishing it again doesn\'t send another one.')}</p>
                        ) : pushAvailable ? (
                            <label className="flex items-center gap-2 text-sm text-gray-700">
                                <input type="checkbox" checked={notify} onChange={(e) => setNotify(e.target.checked)} className="rounded border-gray-300" />
                                {__('When published, send a notification to members who allowed notifications')}
                            </label>
                        ) : (
                            <p className="text-xs text-gray-500">{__('Members see new news on Home and under News.')}</p>
                        )
                    )}
                </div>
            </div>

            <ConfirmModal
                open={!!leaveTo}
                title={__('Leave without saving?')}
                danger
                confirmLabel={__('Leave')}
                message={__('Your changes are not saved.')}
                onConfirm={() => {
                    const url = leaveTo;
                    setLeaveTo(null);
                    skipGuard.current = true;
                    router.visit(url, { onFinish: () => (skipGuard.current = false) });
                }}
                onCancel={() => setLeaveTo(null)}
            />
            <ConfirmModal
                open={confirm === 'delete'}
                title={__('Delete news?')}
                danger
                confirmLabel={__('Delete')}
                message={__x('Delete :title? This can\'t be undone.', { title: <span className="font-semibold">"{post?.title}"</span> })}
                onConfirm={() => { setConfirm(null); doDelete(); }}
                onCancel={() => setConfirm(null)}
            />
            <ConfirmModal
                open={confirm === 'unpublish'}
                title={__('Unpublish?')}
                confirmLabel={__('Unpublish')}
                message={__('Members won\'t see this news any more. It stays as a draft.')}
                onConfirm={() => { setConfirm(null); save(false); }}
                onCancel={() => setConfirm(null)}
            />
        </Layout>
    );
}
