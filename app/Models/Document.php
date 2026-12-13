<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Facades\Storage;

class Document extends Model
{
    public const DISK = 'local';

    protected $fillable = ['title', 'description', 'original_name', 'path', 'mime', 'size', 'sort_order', 'uploaded_by'];

    protected $casts = ['size' => 'integer', 'sort_order' => 'integer'];

    protected static function booted()
    {
        static::deleting(function (Document $doc) {
            Storage::disk(self::DISK)->delete($doc->path);
        });
    }
}
