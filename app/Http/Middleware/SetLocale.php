<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;

// Language of the page: the signed-in user's choice, else this browser's (sign-in page), else English.
class SetLocale
{
    // Languages users can pick. Texts: lang/{code}.json (React and PHP) and lang/{code}/*.php.
    // Kept here and not in config/, which the server may have cached from before a release.
    public const LOCALES = ['en', 'sr'];
    public const COOKIE = 'locale';

    public function handle(Request $request, Closure $next)
    {
        foreach ([$request->user()?->locale, $request->cookie(self::COOKIE)] as $locale) {
            if (in_array($locale, self::LOCALES, true)) {
                app()->setLocale($locale);
                break;
            }
        }

        return $next($request);
    }
}
