<?php

namespace App\Http\Controllers;

use App\Http\Middleware\SetLocale;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Schema;
use Illuminate\Validation\Rule;

class LocaleController extends Controller
{
    // The dictionary as a small script (see resources/js/i18n.js). The address carries the
    // file's time (app.blade.php), so browsers can keep it until the translations change.
    public function messages(string $locale)
    {
        $file = lang_path($locale . '.json');
        abort_unless(in_array($locale, SetLocale::LOCALES, true) && is_file($file), 404);

        $data = json_encode(
            ['locale' => $locale, 'messages' => json_decode(file_get_contents($file), true)],
            JSON_UNESCAPED_UNICODE | JSON_HEX_TAG | JSON_THROW_ON_ERROR
        );

        return response("window.__i18n = $data;")
            ->header('Content-Type', 'application/javascript; charset=utf-8')
            ->header('Cache-Control', 'public, max-age=31536000, immutable');
    }

    // Remembered in this browser, and on the account when signed in (so it follows the user to other devices).
    public function update(Request $request)
    {
        $locale = $request->validate(['locale' => ['required', Rule::in(SetLocale::LOCALES)]])['locale'];

        $user = $request->user();
        if ($user && Schema::hasColumn('users', 'locale')) {
            $user->forceFill(['locale' => $locale])->saveQuietly();
        }

        return back()->withCookie(cookie()->forever(SetLocale::COOKIE, $locale));
    }
}
