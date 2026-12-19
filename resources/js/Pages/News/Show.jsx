import { Link } from '@inertiajs/react';
import Layout from '../../Components/Layout';
import RichTextView from '../../Components/News/RichTextView';
import { newsDate } from '../../Components/News/format';
import ShareWhatsApp, { appUrl } from '../../Components/ShareWhatsApp';
import { __ } from '../../i18n';

export default function NewsShow({ post, canEdit = false }) {
    return (
        <Layout>
            <div className="py-4 max-w-3xl mx-auto">
                <div className="flex items-center justify-between gap-3 mb-4">
                    <Link href="/news" className="text-sm text-blue-600 hover:underline">{__('← All news')}</Link>
                    {canEdit && (
                        <div className="flex flex-wrap gap-2">
                            {post.published_at && <ShareWhatsApp text={`📰 ${post.title}\n${appUrl(`/news/${post.id}`)}`} />}
                            <Link href={`/news/${post.id}/edit`} className="px-3 py-1.5 text-sm bg-gray-100 rounded-lg hover:bg-gray-200">{__('Edit')}</Link>
                        </div>
                    )}
                </div>
                <article className="bg-white rounded-lg shadow p-4 sm:p-6">
                    <div className="text-sm text-gray-500">
                        {post.published_at
                            ? newsDate(post.published_at)
                            : <span className="px-1.5 py-0.5 rounded bg-amber-100 text-amber-800 font-medium">{__('Draft – members don\'t see it')}</span>}
                    </div>
                    <h1 className="mt-1 text-2xl font-bold text-gray-900">{post.title}</h1>
                    <div className="mt-4">
                        <RichTextView content={post.body} />
                    </div>
                </article>
            </div>
        </Layout>
    );
}
