<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Facades\Storage;

class NewsFile extends Model
{
    public const DISK = 'local';

    protected $fillable = ['news_post_id', 'original_name', 'path', 'mime', 'size', 'uploaded_by'];

    protected $casts = ['size' => 'integer'];

    protected static function booted()
    {
        static::deleting(function (NewsFile $file) {
            Storage::disk(self::DISK)->delete($file->path);
        });
    }

    public function url(): string
    {
        return '/news/files/' . $this->id;
    }
}
