<?php

namespace App\Support;

/**
 * Number format for the current language: 1,234.50 in English, 1.234,50 in Serbian.
 */
class LocaleFormat
{
    public static function amount($value): string
    {
        return app()->getLocale() === 'sr'
            ? number_format((float) $value, 2, ',', '.')
            : number_format((float) $value, 2, '.', ',');
    }
}
