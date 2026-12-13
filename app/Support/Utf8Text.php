<?php

namespace App\Support;

// The database connection uses MySQL "utf8" (3 bytes per character), which can't store
// emoji and other 4-byte characters. Editor documents (JSON) are saved with \uXXXX escapes,
// so emoji survive; plain-text fields drop those characters instead of failing to save.
class Utf8Text
{
    // Plain text without 4-byte characters (emoji), trimmed.
    public static function plain(?string $value): ?string
    {
        if ($value === null) return null;
        $clean = preg_replace('/[\x{10000}-\x{10FFFF}]\x{FE0F}?/u', '', $value);
        if ($clean === null) return trim($value);
        return trim(preg_replace('/(?<=\S) {2,}(?=\S)/u', ' ', $clean));
    }

    // Editor document JSON with every non-ASCII character escaped (č, 🐉 …).
    // JSON.parse in the browser turns them back into the same text.
    public static function json(?string $json): ?string
    {
        if ($json === null || $json === '') return $json;
        $decoded = json_decode($json); // objects stay objects, so {} is kept as {}
        if ($decoded === null) return $json;
        return json_encode($decoded, JSON_UNESCAPED_SLASHES) ?: $json;
    }
}
