<?php

namespace App\Http\Controllers;

use App\Support\Utf8Text;
use App\Models\Document;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Inertia\Inertia;

// Club documents (forms, statute): admins upload them, every signed-in user downloads them.
class DocumentController extends Controller
{
    private const MIMES = 'pdf,doc,docx,xls,xlsx,odt,ods,txt,jpg,jpeg,png';
    private const MAX_KB = 20480; // 20 MB
    private const INLINE = ['application/pdf', 'image/jpeg', 'image/png'];

    public static function ready(): bool
    {
        static $ready = null;
        return $ready ??= Schema::hasTable('documents');
    }

    private static function isAdmin(): bool
    {
        return (int) auth()->user()?->role_id === 1;
    }

    public function index()
    {
        $documents = self::ready()
            ? Document::orderBy('sort_order')->orderBy('id')->get()->map(fn (Document $d) => [
                'id' => $d->id,
                'title' => $d->title,
                'description' => $d->description,
                'name' => $d->original_name,
                'ext' => strtoupper(pathinfo($d->original_name, PATHINFO_EXTENSION)),
                'size' => $d->size,
                'inline' => in_array($d->mime, self::INLINE, true),
                'url' => '/documents/' . $d->id . '/file',
                'updated_at' => $d->updated_at?->toIso8601String(),
            ])
            : [];

        return Inertia::render('Documents/Index', [
            'documents' => $documents,
            'canEdit' => self::isAdmin() && self::ready(),
            'notReady' => !self::ready(),
            'maxBytes' => $this->maxBytes(),
        ]);
    }

    public function file(Request $request, Document $document)
    {
        $disk = Storage::disk(Document::DISK);
        abort_unless($disk->exists($document->path), 404);

        $name = $document->original_name;
        $headers = ['X-Content-Type-Options' => 'nosniff', 'Cache-Control' => 'private, max-age=3600'];

        if (in_array($document->mime, self::INLINE, true) && !$request->boolean('download')) {
            if ($document->mime !== 'application/pdf') {
                $headers['Content-Security-Policy'] = "default-src 'none'; img-src 'self'; style-src 'unsafe-inline'; sandbox";
            }
            return response()->file($disk->path($document->path), $headers + [
                'Content-Type' => $document->mime,
                'Content-Disposition' => 'inline; filename="' . (str_replace(['"', '\\'], '', Str::ascii($name)) ?: 'document') . '"',
            ]);
        }

        return $disk->download($document->path, $name, $headers);
    }

    public function store(Request $request)
    {
        abort_unless(self::ready(), 404);
        $data = $request->validate($this->rules(true));

        $document = new Document([
            'title' => Utf8Text::plain($data['title']) ?: 'Document',
            'description' => Utf8Text::plain($data['description'] ?? null) ?: null,
            'sort_order' => (int) Document::max('sort_order') + 1,
            'uploaded_by' => auth()->id(),
        ]);
        $this->putFile($document, $request);
        $document->save();

        return back()->with('success', __('Document added.'));
    }

    public function update(Request $request, Document $document)
    {
        $data = $request->validate($this->rules(false));

        $document->title = Utf8Text::plain($data['title']) ?: 'Document';
        $document->description = Utf8Text::plain($data['description'] ?? null) ?: null;
        if ($request->hasFile('file')) {
            $old = $document->path;
            $this->putFile($document, $request);
            Storage::disk(Document::DISK)->delete($old);
        }
        $document->save();

        return back()->with('success', __('Document saved.'));
    }

    public function destroy(Document $document)
    {
        $document->delete();
        return back()->with('success', __('Document deleted.'));
    }

    // Move one place up or down in the list.
    public function move(Request $request, Document $document)
    {
        $dir = $request->validate(['direction' => 'required|in:up,down'])['direction'];
        $list = Document::orderBy('sort_order')->orderBy('id')->get()->values();
        $i = $list->search(fn ($d) => $d->id === $document->id);
        $j = $dir === 'up' ? $i - 1 : $i + 1;
        if ($i !== false && $j >= 0 && $j < $list->count()) {
            $items = $list->all();
            [$items[$i], $items[$j]] = [$items[$j], $items[$i]];
            foreach ($items as $pos => $doc) {
                if ($doc->sort_order !== $pos + 1) $doc->update(['sort_order' => $pos + 1]);
            }
        }
        return back();
    }

    // ─── Helpers ─────────────────────────────────────────────────────────────

    private function rules(bool $fileRequired): array
    {
        return [
            'title' => 'required|string|max:200',
            'description' => 'nullable|string|max:1000',
            'file' => [$fileRequired ? 'required' : 'nullable', 'file', 'mimes:' . self::MIMES, 'max:' . self::MAX_KB],
        ];
    }

    private function putFile(Document $document, Request $request): void
    {
        $upload = $request->file('file');
        $ext = preg_replace('/[^a-z0-9]/', '', strtolower($upload->getClientOriginalExtension() ?: $upload->extension() ?: 'bin')) ?: 'bin';
        $path = $upload->storeAs('documents', Str::random(40) . '.' . $ext, Document::DISK);
        abort_unless($path, 500, __('The file could not be saved on the server.'));

        $document->path = $path;
        $document->original_name = Str::limit($upload->getClientOriginalName() ?: 'document.' . $ext, 250, '');
        $document->mime = $upload->getMimeType();
        $document->size = $upload->getSize() ?: 0;
    }

    private function maxBytes(): int
    {
        $limit = self::MAX_KB * 1024;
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
