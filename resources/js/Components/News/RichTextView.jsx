import { EditorContent, useEditor } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import Image from '@tiptap/extension-image';

// Read-only display of an editor document (JSON string), styled like the editor.
export default function RichTextView({ content }) {
    let doc = null;
    try { doc = content ? JSON.parse(content) : null; } catch { doc = null; }

    const editor = useEditor({
        editable: false,
        extensions: [
            StarterKit.configure({
                heading: { levels: [2, 3] },
                link: { openOnClick: true, HTMLAttributes: { target: '_blank', rel: 'noopener noreferrer' } },
            }),
            Image,
        ],
        content: doc || '',
        editorProps: { attributes: { class: 'note-content focus:outline-none' } },
    }, [content]);

    if (!doc) return null;
    return <EditorContent editor={editor} />;
}
