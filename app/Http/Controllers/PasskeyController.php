<?php

namespace App\Http\Controllers;

use App\Models\Passkey;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\ValidationException;
use lbuchs\WebAuthn\Binary\ByteBuffer;
use lbuchs\WebAuthn\WebAuthn;
use lbuchs\WebAuthn\WebAuthnException;

/**
 * Sign-in with a passkey (WebAuthn), next to email and password. Each ceremony has two steps:
 * the server hands out a one-time challenge (options), the device signs it, the server checks it.
 */
class PasskeyController extends Controller
{
    // Session key: when the user last proved who they are (password or passkey) in this session.
    public const CONFIRMED_KEY = 'passkeys.confirmed_at';
    // Session key: set by a password sign-in, so Home can offer to add a passkey.
    public const OFFER_KEY = 'passkeys.offer';

    private const CHALLENGE_KEY = 'passkeys.challenge';
    private const CHALLENGE_SECONDS = 300;
    private const CONFIRM_SECONDS = 900;
    private const MAX_PER_USER = 10;

    // ---- Signing in (guests) ----

    public function loginOptions(Request $request)
    {
        $this->abortUnlessAvailable();

        // No list of credentials: the device offers the passkeys it has for this site.
        $args = $this->webAuthn($request)->getGetArgs([], self::CHALLENGE_SECONDS, true, true, true, true, true, 'required');
        $this->rememberChallenge($request, 'login', $args->publicKey->challenge);

        return response()->json($args->publicKey);
    }

    public function login(Request $request)
    {
        $this->abortUnlessAvailable();
        $data = $request->validate([
            'id' => ['required', 'string', 'max:2000'],
            'clientDataJSON' => ['required', 'string', 'max:10000'],
            'authenticatorData' => ['required', 'string', 'max:10000'],
            'signature' => ['required', 'string', 'max:10000'],
            'userHandle' => ['nullable', 'string', 'max:200'],
            'remember' => ['boolean'],
        ]);

        $challenge = $this->takeChallenge($request, 'login');
        $passkey = Passkey::with('user.member')->where('credential_hash', hash('sha256', $data['id']))->first();

        if (!$passkey || !$passkey->user) {
            $this->fail(__('This passkey is not known here any more. Sign in with your password and add it again.'));
        }

        try {
            $clientData = $this->decode($data['clientDataJSON']);
            $this->checkOrigin($request, $clientData);

            if (!empty($data['userHandle']) && $this->decode($data['userHandle']) !== $this->userHandle($passkey->user)) {
                throw new WebAuthnException('user handle does not match');
            }

            $webAuthn = $this->webAuthn($request);
            $webAuthn->processGet(
                $clientData,
                $this->decode($data['authenticatorData']),
                $this->decode($data['signature']),
                $passkey->public_key,
                $challenge,
                $passkey->sign_count,
                true
            );
        } catch (WebAuthnException $e) {
            $this->fail(__('The passkey could not be verified. Please try again or use your password.'));
        }

        $user = $passkey->user;
        if ($user->member && !$user->member->is_active) {
            $this->fail(__('Your account is inactive. Please contact the club administrator.'));
        }

        $passkey->update(['sign_count' => $webAuthn->getSignatureCounter() ?? 0, 'last_used_at' => now()]);

        Auth::login($user, $request->boolean('remember'));
        $request->session()->regenerate();
        $request->session()->put(self::CONFIRMED_KEY, now()->timestamp);

        return response()->json(['redirect' => $request->session()->pull('url.intended', '/')]);
    }

    // ---- Adding and removing (signed-in user, own passkeys only) ----

    public function registerOptions(Request $request)
    {
        $this->abortUnlessAvailable();
        $request->validate(['password' => ['nullable', 'string']]);
        $user = $request->user();

        // A passkey is a lasting way into the account, so someone holding an unlocked phone
        // must not be able to add one: ask for the password unless they have just signed in.
        if ($request->filled('password')) {
            if (!Hash::check($request->password, $user->password)) {
                throw ValidationException::withMessages(['password' => __('This password is not correct.')]);
            }
            $request->session()->put(self::CONFIRMED_KEY, now()->timestamp);
        } elseif (!$this->recentlyConfirmed($request)) {
            return response()->json(['message' => __('Enter your password to add a passkey.'), 'passwordRequired' => true], 423);
        }

        $existing = Passkey::where('user_id', $user->id)->pluck('credential_id');
        if ($existing->count() >= self::MAX_PER_USER) {
            $this->fail(__('You already have :count passkeys. Remove one first.', ['count' => self::MAX_PER_USER]));
        }

        $args = $this->webAuthn($request)->getCreateArgs(
            $this->userHandle($user),
            $user->email,
            $user->name,
            self::CHALLENGE_SECONDS,
            'required',
            'required',
            null,
            $existing->map(fn ($id) => $this->decode($id))->all()
        );
        $options = $args->publicKey;
        // We don't check which make of device it is, so don't ask for its certificate.
        $options->attestation = 'none';
        // ES256 and RS256: every device supports one of them, and so does every PHP OpenSSL.
        $options->pubKeyCredParams = [
            ['type' => 'public-key', 'alg' => -7],
            ['type' => 'public-key', 'alg' => -257],
        ];
        unset($options->extensions);
        $this->rememberChallenge($request, 'register', $options->challenge);

        return response()->json($options);
    }

    public function store(Request $request)
    {
        $this->abortUnlessAvailable();
        $data = $request->validate([
            'clientDataJSON' => ['required', 'string', 'max:10000'],
            'attestationObject' => ['required', 'string', 'max:50000'],
        ]);

        $challenge = $this->takeChallenge($request, 'register');

        try {
            $clientData = $this->decode($data['clientDataJSON']);
            $this->checkOrigin($request, $clientData);
            $created = $this->webAuthn($request)->processCreate($clientData, $this->decode($data['attestationObject']), $challenge, true);
        } catch (WebAuthnException $e) {
            $this->fail(__('The passkey could not be added. Please try again.'));
        }

        $credentialId = $this->encode($created->credentialId);
        $hash = hash('sha256', $credentialId);
        if (Passkey::where('credential_hash', $hash)->exists()) {
            $this->fail(__('This passkey has already been added.'));
        }

        Passkey::create([
            'user_id' => $request->user()->id,
            'name' => $this->deviceName((string) $request->userAgent()),
            'credential_id' => $credentialId,
            'credential_hash' => $hash,
            'public_key' => $created->credentialPublicKey,
            'sign_count' => $created->signatureCounter ?? 0,
        ]);
        $request->session()->forget(self::OFFER_KEY);

        return response()->json(['ok' => true], 201);
    }

    public function destroy(Request $request, int $passkey)
    {
        $this->abortUnlessAvailable();
        Passkey::where('user_id', $request->user()->id)->findOrFail($passkey)->delete();

        return back()->with('success', __('Passkey removed.'));
    }

    // ---- Page props ----

    // The signed-in user's passkeys for their profile; null hides the section.
    public static function forProfile(Request $request): ?array
    {
        if ($request->session()->has(ImpersonationController::SESSION_KEY) || !Passkey::available()) return null;

        return Passkey::where('user_id', $request->user()->id)->orderBy('id')->get()
            ->map(fn ($p) => [
                'id' => $p->id,
                'name' => $p->name,
                'created_at' => $p->created_at?->toIso8601String(),
                'last_used_at' => $p->last_used_at?->toIso8601String(),
            ])->all();
    }

    // Home offers a passkey after a password sign-in, to users with a profile and no passkey yet.
    public static function offerOnHome(Request $request): bool
    {
        return $request->session()->has(self::OFFER_KEY)
            && !$request->session()->has(ImpersonationController::SESSION_KEY)
            && Passkey::available()
            && $request->user()->member()->exists()
            && !Passkey::where('user_id', $request->user()->id)->exists();
    }

    // Called after every successful password sign-in.
    public static function passwordConfirmed(Request $request): void
    {
        $request->session()->put(self::CONFIRMED_KEY, now()->timestamp);
        $request->session()->put(self::OFFER_KEY, true);
    }

    // ---- Helpers ----

    private function abortUnlessAvailable(): void
    {
        abort_unless(Passkey::available(), 404);
    }

    private function webAuthn(Request $request): WebAuthn
    {
        // Passkeys belong to the host the app runs on; binary values travel as base64url.
        return new WebAuthn(env('CLUB_NAME', 'ClubMotion'), $request->getHost(), ['none', 'packed'], true);
    }

    // The library also accepts hosts that merely end with ours; allow only this exact host.
    private function checkOrigin(Request $request, string $clientDataJSON): void
    {
        $origin = json_decode($clientDataJSON)->origin ?? null;
        $host = is_string($origin) ? parse_url($origin, PHP_URL_HOST) : null;
        if (!is_string($host) || strcasecmp($host, $request->getHost()) !== 0) {
            throw new WebAuthnException('invalid origin', WebAuthnException::INVALID_ORIGIN);
        }
    }

    private function rememberChallenge(Request $request, string $for, ByteBuffer $challenge): void
    {
        $request->session()->put(self::CHALLENGE_KEY, [
            'for' => $for,
            'value' => bin2hex($challenge->getBinaryString()),
            'at' => now()->timestamp,
        ]);
    }

    // A challenge works once, only for what it was made for, and for a few minutes.
    private function takeChallenge(Request $request, string $for): string
    {
        $saved = $request->session()->pull(self::CHALLENGE_KEY);
        if (!$saved || $saved['for'] !== $for || now()->timestamp - $saved['at'] > self::CHALLENGE_SECONDS) {
            $this->fail(__('This took too long. Please try again.'));
        }

        return hex2bin($saved['value']);
    }

    private function recentlyConfirmed(Request $request): bool
    {
        return now()->timestamp - (int) $request->session()->get(self::CONFIRMED_KEY, 0) <= self::CONFIRM_SECONDS;
    }

    // What the device stores as the account's id. Never shown to anyone.
    private function userHandle(User $user): string
    {
        return 'user-' . $user->id;
    }

    private function encode(string $binary): string
    {
        return rtrim(strtr(base64_encode($binary), '+/', '-_'), '=');
    }

    private function decode(string $base64url): string
    {
        $binary = base64_decode(strtr($base64url, '-_', '+/'), true);
        if ($binary === false) throw new WebAuthnException('invalid base64url', WebAuthnException::BYTEBUFFER);

        return $binary;
    }

    private function deviceName(string $userAgent): string
    {
        foreach (['iPhone' => 'iPhone', 'iPad' => 'iPad', 'Android' => 'Android', 'Macintosh' => 'Mac', 'Windows' => 'Windows', 'CrOS' => 'Chromebook', 'Linux' => 'Linux'] as $needle => $name) {
            if (str_contains($userAgent, $needle)) return $name;
        }

        return 'Passkey';
    }

    /** @return never */
    private function fail(string $message)
    {
        throw ValidationException::withMessages(['passkey' => $message]);
    }
}
