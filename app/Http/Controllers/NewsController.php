<?php

namespace App\Http\Controllers;

use App\Support\Utf8Text;
use App\Models\NewsFile;
use App\Models\NewsPost;
use App\Services\OneSignalPush;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Inertia\Inertia;

// Club news: admins write posts (text with pictures), every signed-in user reads them.
class NewsController extends Controller
{
    private const IMAGE_MIMES = ['image/jpeg', 'image/png', 'image/gif', 'image/webp'];
    private const MAX_IMAGE_KB = 10240; // 10 MB

    public static function ready(): bool
    {
        return Schema::hasTable('news_posts') && Schema::hasTable('news_files');
    }

    private static function isAdmin(): bool
    {
        return (int) auth()->user()?->role_id === 1;
    }

    // Home page: the newest posts of the last 30 days.
    public static function homeCard(): array
    {
        if (!self::ready()) return [];
        return NewsPost::published()
            ->where('published_at', '>=', now()->subDays(30))
            ->orderByDesc('published_at')->limit(2)->get()
            ->map(fn (NewsPost $p) => [
                'id' => $p->id,
                'title' => $p->title,
                'excerpt' => $p->excerpt(140),
                'published_at' => $p->published_at->toIso8601String(),
            ])->all();
    }

    public function index()
    {
        if (!self::ready()) {
            return Inertia::render('News/Index', ['posts' => [], 'drafts' => [], 'canEdit' => false, 'notReady' => true]);
        }

        $posts = NewsPost::published()->orderByDesc('published_at')->paginate(15);
        $posts->getCollection()->transform(fn (NewsPost $p) => $this->listItem($p));

        $drafts = self::isAdmin()
            ? NewsPost::where(fn ($q) => $q->whereNull('published_at')->orWhere('published_at', '>', now()))
                ->orderByDesc('updated_at')->get()->map(fn (NewsPost $p) => $this->listItem($p))
            : [];

        return Inertia::render('News/Index', [
            'posts' => $posts,
            'drafts' => $drafts,
            'canEdit' => self::isAdmin(),
        ]);
    }

    public function show(NewsPost $post)
    {
        abort_unless($post->published_at && $post->published_at->lte(now()) || self::isAdmin(), 404);

        return Inertia::render('News/Show', [
            'post' => [
                'id' => $post->id,
                'title' => $post->title,
                'body' => $post->body,
                'published_at' => $post->published_at?->toIso8601String(),
                'author' => $post->author?->name,
            ],
            'canEdit' => self::isAdmin(),
        ]);
    }

    public function create()
    {
        abort_unless(self::ready(), 404);
        return Inertia::render('News/Edit', [
            'post' => null,
            'pushAvailable' => OneSignalPush::isConfigured(),
            'maxImageBytes' => $this->maxImageBytes(),
        ]);
    }

    public function edit(NewsPost $post)
    {
        return Inertia::render('News/Edit', [
            'post' => [
                'id' => $post->id,
                'title' => $post->title,
                'body' => $post->body,
                'published' => $post->published_at !== null,
                'published_at' => $post->published_at?->toIso8601String(),
                'notified' => $post->notified_at !== null,
            ],
            'pushAvailable' => OneSignalPush::isConfigured(),
            'maxImageBytes' => $this->maxImageBytes(),
        ]);
    }

    public function store(Request $request)
    {
        abort_unless(self::ready(), 404);
        $data = $this->validatePost($request);

        $post = NewsPost::create([
            'title' => $data['title'],
            'body' => $data['body'],
            'body_text' => $data['body_text'],
            'published_at' => $data['published'] ? now() : null,
            'author_id' => auth()->id(),
        ]);
        $this->syncFiles($post, $data['body']);
        if ($data['published'] && $data['notify']) $this->notify($post);

        return redirect('/news/' . $post->id)->with('success', $data['published'] ? __('The news is published.') : __('Draft saved.'));
    }

    public function update(Request $request, NewsPost $post)
    {
        $data = $this->validatePost($request);
        $firstPublish = $data['published'] && $post->published_at === null;

        $post->update([
            'title' => $data['title'],
            'body' => $data['body'],
            'body_text' => $data['body_text'],
            'published_at' => $data['published'] ? ($post->published_at ?? now()) : null,
        ]);
        $this->syncFiles($post, $data['body']);
        if ($firstPublish && $data['notify']) $this->notify($post);

        return redirect('/news/' . $post->id)->with('success', $firstPublish ? __('The news is published.') : __('Saved.'));
    }

    public function destroy(NewsPost $post)
    {
        $post->files()->get()->each->delete();
        $post->delete();
        return redirect('/news')->with('success', __('The news was deleted.'));
    }

    // Pasted or picked images are uploaded right away; they are linked to the post when it is saved.
    public function filesStore(Request $request)
    {
        $request->validate([
            'file' => ['required', 'file', 'mimetypes:' . implode(',', self::IMAGE_MIMES), 'max:' . self::MAX_IMAGE_KB],
        ]);

        // Uploads never saved into a post (editor closed without saving).
        NewsFile::whereNull('news_post_id')->where('created_at', '<', now()->subDays(2))->limit(50)->get()->each->delete();

        $upload = $request->file('file');
        $ext = preg_replace('/[^a-z0-9]/', '', strtolower($upload->getClientOriginalExtension() ?: $upload->extension() ?: 'jpg')) ?: 'jpg';
        $path = $upload->storeAs('news/' . now()->format('Y/m'), Str::random(40) . '.' . $ext, NewsFile::DISK);
        if (!$path) {
            return response()->json(['message' => __('The image could not be saved on the server.')], 500);
        }

        $file = NewsFile::create([
            'original_name' => Str::limit($upload->getClientOriginalName() ?: 'image.' . $ext, 250, ''),
            'path' => $path,
            'mime' => $upload->getMimeType(),
            'size' => $upload->getSize() ?: 0,
            'uploaded_by' => auth()->id(),
        ]);

        return response()->json(['id' => $file->id, 'name' => $file->original_name, 'url' => $file->url()]);
    }

    public function filesShow(NewsFile $file)
    {
        $disk = Storage::disk(NewsFile::DISK);
        abort_unless(in_array($file->mime, self::IMAGE_MIMES, true) && $disk->exists($file->path), 404);

        return response()->file($disk->path($file->path), [
            'Content-Type' => $file->mime,
            'X-Content-Type-Options' => 'nosniff',
            'Content-Security-Policy' => "default-src 'none'; sandbox",
            'Cache-Control' => 'private, max-age=604800',
        ]);
    }

    // ─── Helpers ─────────────────────────────────────────────────────────────

    private function validatePost(Request $request): array
    {
        $data = $request->validate([
            'title' => 'required|string|max:200',
            'body' => 'nullable|string|max:2000000',
            'body_text' => 'nullable|string|max:200000',
            'published' => 'required|boolean',
            'notify' => 'nullable|boolean',
        ]);

        $body = $data['body'] ?? null;
        if ($body !== null && $body !== '') {
            $decoded = json_decode($body, true);
            abort_unless(is_array($decoded) && ($decoded['type'] ?? null) === 'doc', 422, __('Invalid news content.'));
        } else {
            $body = null;
        }

        return [
            'title' => Utf8Text::plain($data['title']) ?: 'News',
            'body' => Utf8Text::json($body),
            'body_text' => isset($data['body_text']) ? Utf8Text::plain($data['body_text']) : null,
            'published' => (bool) $data['published'],
            'notify' => (bool) ($data['notify'] ?? false),
        ];
    }

    // Link the images used in the text to the post; delete the ones no longer used.
    private function syncFiles(NewsPost $post, ?string $body): void
    {
        $ids = $body ? $this->imageIds(json_decode($body, true)) : [];
        if ($ids) {
            NewsFile::whereIn('id', $ids)
                ->where(fn ($q) => $q->whereNull('news_post_id')->orWhere('news_post_id', $post->id))
                ->update(['news_post_id' => $post->id]);
        }
        NewsFile::where('news_post_id', $post->id)->whereNotIn('id', $ids ?: [0])->get()->each->delete();
    }

    private function imageIds($node): array
    {
        if (!is_array($node)) return [];
        $ids = [];
        if (($node['type'] ?? null) === 'image'
            && preg_match('#^/news/files/(\d+)$#', (string) ($node['attrs']['src'] ?? ''), $m)) {
            $ids[] = (int) $m[1];
        }
        foreach ($node['content'] ?? [] as $child) {
            array_push($ids, ...$this->imageIds($child));
        }
        return $ids;
    }

    // Push notification to everyone who allowed notifications in the app. Best effort.
    // Sent once per post: unpublishing and publishing again doesn't repeat it.
    private function notify(NewsPost $post): void
    {
        if (!OneSignalPush::isConfigured()) return;
        $tracked = Schema::hasColumn('news_posts', 'notified_at');
        if ($tracked && !NewsPost::whereKey($post->id)->whereNull('notified_at')->toBase()->update(['notified_at' => now()])) return;

        try {
            (new OneSignalPush)->toEveryone($post->title, $post->excerpt(120) ?: OneSignalPush::inEachLanguage(fn () => __('New club news')), url('/news/' . $post->id));
        } catch (\Throwable $e) {
            Log::warning('News push failed', ['post' => $post->id, 'message' => $e->getMessage()]);
        }
    }

    private function listItem(NewsPost $p): array
    {
        return [
            'id' => $p->id,
            'title' => $p->title,
            'excerpt' => $p->excerpt(),
            'cover' => $p->coverUrl(),
            'published_at' => $p->published_at?->toIso8601String(),
            'updated_at' => $p->updated_at?->toIso8601String(),
        ];
    }

    private function maxImageBytes(): int
    {
        $limit = self::MAX_IMAGE_KB * 1024;
        foreach (['upload_max_filesize', 'post_max_size'] as $key) {
            $v = trim((string) ini_get($key));
            if ($v === '') continue;
            $n = (int) $v;
            $bytes = match (strtolower(substr($v, -1))) { 'g' => $n * 1024 ** 3, 'm' => $n * 1024 ** 2, 'k' => $n * 1024, default => $n };
            if ($bytes > 0) $limit = min($limit, $bytes);
        }
        return $limit;
    }
}
