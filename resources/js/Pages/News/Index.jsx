import { Link } from '@inertiajs/react';
import Layout from '../../Components/Layout';
import { newsDate } from '../../Components/News/format';
import { __ } from '../../i18n';

function PostCard({ post, draft }) {
    return (
        <Link href={`/news/${post.id}`} className="flex gap-4 bg-white rounded-lg shadow p-4 hover:shadow-md transition-shadow">
            {post.cover && (
                <img src={post.cover} alt="" loading="lazy" className="w-24 h-24 sm:w-32 sm:h-24 object-cover rounded shrink-0 bg-gray-100" />
            )}
            <div className="min-w-0">
                <div className="text-xs text-gray-500">
                    {draft
                        ? <span className="px-1.5 py-0.5 rounded bg-amber-100 text-amber-800 font-medium">{__('Draft')}</span>
                        : newsDate(post.published_at)}
                </div>
                <h2 className="mt-1 font-semibold text-gray-900 leading-snug">{post.title}</h2>
                {post.excerpt && <p className="mt-1 text-sm text-gray-600 line-clamp-2">{post.excerpt}</p>}
            </div>
        </Link>
    );
}

export default function NewsIndex({ posts, drafts = [], canEdit = false, notReady = false }) {
    const list = posts?.data ?? [];

    return (
        <Layout>
            <div className="py-4 max-w-3xl mx-auto">
                <div className="flex items-center justify-between gap-3 mb-4">
                    <h1 className="text-2xl font-bold text-gray-800">{__('News')}</h1>
                    {canEdit && (
                        <Link href="/news/create" className="px-4 py-2 text-sm bg-blue-600 text-white rounded-lg hover:bg-blue-700">
                            {__('+ Write news')}
                        </Link>
                    )}
                </div>

                {notReady && (
                    <div className="mb-4 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
                        {__('News needs a database update: Settings → App settings → Database updates.')}
                    </div>
                )}

                {drafts.length > 0 && (
                    <div className="mb-6 space-y-3">
                        <h2 className="text-sm font-semibold text-gray-500 uppercase">{__('Drafts (only admins see them)')}</h2>
                        {drafts.map((p) => <PostCard key={p.id} post={p} draft />)}
                    </div>
                )}

                <div className="space-y-3">
                    {list.map((p) => <PostCard key={p.id} post={p} />)}
                    {!notReady && list.length === 0 && (
                        <p className="text-gray-500 bg-white rounded-lg shadow p-6 text-center">{drafts.length ? __('No published news yet.') : __('No news yet.')}</p>
                    )}
                </div>

                {(posts?.prev_page_url || posts?.next_page_url) && (
                    <div className="mt-6 flex justify-between">
                        {posts.prev_page_url ? <Link href={posts.prev_page_url} className="text-blue-600 hover:underline">{__('← Newer')}</Link> : <span />}
                        {posts.next_page_url ? <Link href={posts.next_page_url} className="text-blue-600 hover:underline">{__('Older →')}</Link> : <span />}
                    </div>
                )}
            </div>
        </Layout>
    );
}
