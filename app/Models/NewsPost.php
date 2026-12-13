<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Str;

class NewsPost extends Model
{
    protected $fillable = ['title', 'body', 'body_text', 'published_at', 'author_id'];

    protected $casts = [
        'published_at' => 'datetime',
    ];

    public function author()
    {
        return $this->belongsTo(User::class, 'author_id');
    }

    public function files()
    {
        return $this->hasMany(NewsFile::class);
    }

    public function scopePublished($query)
    {
        return $query->whereNotNull('published_at')->where('published_at', '<=', now());
    }

    public function excerpt(int $length = 220): string
    {
        return Str::limit(trim(preg_replace('/\s+/', ' ', (string) $this->body_text)), $length);
    }

    // First image of the post, shown as its picture in the list.
    public function coverUrl(): ?string
    {
        $doc = json_decode((string) $this->body, true);
        return is_array($doc) ? self::firstImage($doc) : null;
    }

    private static function firstImage(array $node): ?string
    {
        if (($node['type'] ?? null) === 'image' && !empty($node['attrs']['src'])) {
            return (string) $node['attrs']['src'];
        }
        foreach ($node['content'] ?? [] as $child) {
            if (is_array($child) && ($src = self::firstImage($child))) return $src;
        }
        return null;
    }
}
