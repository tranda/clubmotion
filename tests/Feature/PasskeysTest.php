<?php

namespace Tests\Feature;

use App\Http\Controllers\ImpersonationController;
use App\Models\Member;
use App\Models\Passkey;
use App\Models\Role;
use App\Models\User;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Schema;
use Tests\TestCase;

class PasskeysTest extends TestCase
{
    // The private key and credential id of a pretend phone.
    private $key;
    private string $credentialId;

    // Full migration history is MySQL-only: build the tables these pages use, then run the real migration.
    protected function setUp(): void
    {
        parent::setUp();
        config(['database.default' => 'sqlite', 'database.connections.sqlite.database' => ':memory:']);
        \DB::purge('sqlite');

        Schema::create('roles', function (Blueprint $t) { $t->id(); $t->string('name')->unique(); $t->string('description')->nullable(); $t->timestamps(); });
        Schema::create('users', function (Blueprint $t) {
            $t->id(); $t->string('name'); $t->string('email')->unique(); $t->timestamp('email_verified_at')->nullable();
            $t->string('password'); $t->rememberToken(); $t->foreignId('role_id')->nullable(); $t->timestamps();
        });
        Schema::create('members', function (Blueprint $t) {
            $t->id(); $t->string('name'); $t->string('email')->nullable(); $t->boolean('is_active')->default(true); $t->date('registration_date')->nullable(); $t->date('deactivation_date')->nullable();
            $t->foreignId('user_id')->nullable(); $t->timestamps();
        });
        Schema::create('join_requests', function (Blueprint $t) { $t->id(); $t->string('status')->nullable(); $t->timestamps(); });
        $this->migration()->up();

        $this->withoutMiddleware([\App\Http\Middleware\VerifyCsrfToken::class]);

        $this->key = openssl_pkey_new(['private_key_type' => OPENSSL_KEYTYPE_EC, 'curve_name' => 'prime256v1']);
        $this->credentialId = random_bytes(32);
    }

    private function migration()
    {
        return require database_path('migrations/2026_12_22_120000_create_passkeys_table.php');
    }

    private function user(bool $active = true): User
    {
        $user = User::factory()->create([
            'role_id' => Role::firstOrCreate(['name' => 'user'])->id,
            'password' => Hash::make('secret-pass'),
        ]);
        Member::unguarded(fn () => Member::create(['name' => $user->name, 'email' => $user->email, 'is_active' => $active, 'user_id' => $user->id]));

        return $user;
    }

    private function b64(string $binary): string
    {
        return rtrim(strtr(base64_encode($binary), '+/', '-_'), '=');
    }

    private function clientData(string $type, string $challenge, string $origin): string
    {
        return json_encode(['type' => $type, 'challenge' => $challenge, 'origin' => $origin, 'crossOrigin' => false]);
    }

    // flags: user present (1), user verified (4), credential included (64)
    private function authData(int $flags, int $count, string $rpId = 'localhost'): string
    {
        return hash('sha256', $rpId, true) . chr($flags) . pack('N', $count);
    }

    private function attestation(string $challenge, string $origin = 'http://localhost', int $flags = 0x45): array
    {
        $ec = openssl_pkey_get_details($this->key)['ec'];
        $cose = "\xA5\x01\x02\x03\x26\x20\x01\x21\x58\x20" . str_pad($ec['x'], 32, "\0", STR_PAD_LEFT)
            . "\x22\x58\x20" . str_pad($ec['y'], 32, "\0", STR_PAD_LEFT);
        $auth = $this->authData($flags, 0) . str_repeat("\0", 16) . pack('n', 32) . $this->credentialId . $cose;

        return [
            'clientDataJSON' => $this->b64($this->clientData('webauthn.create', $challenge, $origin)),
            'attestationObject' => $this->b64("\xA3\x63fmt\x64none\x67attStmt\xA0\x68authData\x58" . chr(strlen($auth)) . $auth),
        ];
    }

    private function assertion(string $challenge, User $user, array $o = []): array
    {
        $client = $this->clientData('webauthn.get', $challenge, $o['origin'] ?? 'http://localhost');
        $auth = $this->authData($o['flags'] ?? 0x05, $o['count'] ?? 0);
        openssl_sign($auth . hash('sha256', $client, true), $signature, $o['key'] ?? $this->key, OPENSSL_ALGO_SHA256);

        return [
            'id' => $this->b64($this->credentialId),
            'clientDataJSON' => $this->b64($client),
            'authenticatorData' => $this->b64($auth),
            'signature' => $this->b64($signature),
            'userHandle' => $this->b64($o['handle'] ?? 'user-' . $user->id),
            'remember' => $o['remember'] ?? false,
        ];
    }

    // A passkey made with the pretend phone, without going through the pages.
    private function passkeyFor(User $user, int $count = 0): Passkey
    {
        $id = $this->b64($this->credentialId);

        return Passkey::create([
            'user_id' => $user->id, 'name' => 'iPhone', 'credential_id' => $id, 'credential_hash' => hash('sha256', $id),
            'public_key' => openssl_pkey_get_details($this->key)['key'], 'sign_count' => $count,
        ]);
    }

    private function loginChallenge(): string
    {
        return $this->postJson('/passkeys/login/options')->assertOk()->assertJsonPath('rpId', 'localhost')
            ->assertJsonPath('userVerification', 'required')->json('challenge');
    }

    public function test_add_a_passkey_then_sign_in_with_it(): void
    {
        $user = $this->user();
        $this->post('/login', ['email' => $user->email, 'password' => 'secret-pass'])->assertRedirect('/');

        $options = $this->postJson('/passkeys/options')->assertOk()->assertJsonPath('attestation', 'none')
            ->assertJsonPath('authenticatorSelection.residentKey', 'required')->json();
        $this->assertSame($this->b64('user-' . $user->id), $options['user']['id']);
        $this->withHeader('User-Agent', 'Mozilla/5.0 (iPhone; CPU iPhone OS 19_0 like Mac OS X)')
            ->postJson('/passkeys', $this->attestation($options['challenge']))->assertCreated();
        $this->assertSame('iPhone', Passkey::sole()->name);

        // The same device is listed as already added.
        $this->postJson('/passkeys/options')->assertOk()->assertJsonPath('excludeCredentials.0.id', $this->b64($this->credentialId));

        $this->post('/logout');
        $this->assertGuest();

        $this->get('/polls')->assertRedirect('/login'); // remembered, so sign-in goes back there
        $this->postJson('/passkeys/login', $this->assertion($this->loginChallenge(), $user, ['remember' => true]))
            ->assertOk()->assertJsonPath('redirect', url('/polls'));
        $this->assertAuthenticatedAs($user);
        $this->assertNotNull(Passkey::sole()->last_used_at);
        $this->assertNotNull($user->fresh()->remember_token);
    }

    public function test_bad_sign_ins_are_refused(): void
    {
        $user = $this->user();
        $this->passkeyFor($user, 5);
        $otherKey = openssl_pkey_new(['private_key_type' => OPENSSL_KEYTYPE_EC, 'curve_name' => 'prime256v1']);

        $bad = [
            'signed by another key' => ['key' => $otherKey, 'count' => 6],
            'another site' => ['origin' => 'https://evil.example', 'count' => 6],
            'host that ends with ours' => ['origin' => 'https://evil-localhost', 'count' => 6],
            'Android app' => ['origin' => 'android:apk-key-hash:abc', 'count' => 6],
            'no Face ID or PIN' => ['flags' => 0x01, 'count' => 6],
            'another user' => ['handle' => 'user-999', 'count' => 6],
            'copied device (old counter)' => ['count' => 5],
        ];
        foreach ($bad as $case => $o) {
            $r = $this->postJson('/passkeys/login', $this->assertion($this->loginChallenge(), $user, $o));
            $this->assertSame(422, $r->status(), $case);
            $this->assertGuest();
        }

        // Wrong challenge, and a challenge used a second time.
        $this->loginChallenge();
        $this->postJson('/passkeys/login', $this->assertion($this->b64(random_bytes(32)), $user, ['count' => 6]))->assertStatus(422);
        $challenge = $this->loginChallenge();
        $good = $this->assertion($challenge, $user, ['count' => 6]);
        $this->postJson('/passkeys/login', $good)->assertOk();
        $this->post('/logout');
        $this->postJson('/passkeys/login', $good)->assertStatus(422);
        $this->assertGuest();
    }

    public function test_expired_challenge_unknown_passkey_and_garbage(): void
    {
        $user = $this->user();
        $challenge = $this->loginChallenge();
        $this->postJson('/passkeys/login', $this->assertion($challenge, $user))->assertStatus(422); // not added

        $this->passkeyFor($user);
        $challenge = $this->loginChallenge();
        $this->travel(6)->minutes();
        $this->postJson('/passkeys/login', $this->assertion($challenge, $user))->assertStatus(422);

        $garbage = $this->assertion($this->loginChallenge(), $user);
        $this->postJson('/passkeys/login', ['authenticatorData' => 'AAAA', 'clientDataJSON' => '!!'] + $garbage)->assertStatus(422);
        $this->assertGuest();
    }

    public function test_inactive_member_cannot_sign_in(): void
    {
        $user = $this->user(false);
        $this->passkeyFor($user);
        $this->postJson('/passkeys/login', $this->assertion($this->loginChallenge(), $user))
            ->assertStatus(422)->assertJsonPath('errors.passkey.0', 'Your account is inactive. Please contact the club administrator.');
        $this->assertGuest();
    }

    public function test_adding_needs_a_recent_password(): void
    {
        $user = $this->user();
        $this->actingAs($user);
        $this->postJson('/passkeys/options')->assertStatus(423);
        $this->postJson('/passkeys/options', ['password' => 'wrong'])->assertStatus(422)->assertJsonValidationErrors('password');
        $this->postJson('/passkeys/options')->assertStatus(423);
        $challenge = $this->postJson('/passkeys/options', ['password' => 'secret-pass'])->assertOk()->json('challenge');

        // Without Face ID / PIN, or made on another site: refused.
        $this->postJson('/passkeys', $this->attestation($challenge, 'http://localhost', 0x41))->assertStatus(422);
        $challenge = $this->postJson('/passkeys/options')->json('challenge');
        $this->postJson('/passkeys', $this->attestation($challenge, 'https://evil.example'))->assertStatus(422);
        // Without asking for a challenge first: refused.
        $this->postJson('/passkeys', $this->attestation($challenge))->assertStatus(422);
        $this->assertSame(0, Passkey::count());

        $this->travel(16)->minutes();
        $this->postJson('/passkeys/options')->assertStatus(423);
    }

    public function test_users_remove_only_their_own(): void
    {
        $owner = $this->user();
        $passkey = $this->passkeyFor($owner);

        $this->actingAs($this->user())->delete('/passkeys/' . $passkey->id)->assertNotFound();
        $this->assertSame(1, Passkey::count());
        $this->actingAs($owner)->delete('/passkeys/' . $passkey->id)->assertRedirect();
        $this->assertSame(0, Passkey::count());
    }

    public function test_view_as_member_cannot_add(): void
    {
        $this->actingAs($this->user())->withSession([ImpersonationController::SESSION_KEY => 1, 'passkeys.confirmed_at' => now()->timestamp])
            ->postJson('/passkeys/options')->assertForbidden();
    }

    public function test_hidden_until_the_database_update_is_run(): void
    {
        $this->get('/login')->assertOk()->assertInertia(fn ($p) => $p->where('passkeys', true));
        $this->migration()->down();

        $this->get('/login')->assertOk()->assertInertia(fn ($p) => $p->where('passkeys', false));
        $this->postJson('/passkeys/login/options')->assertNotFound();
        $user = $this->user();
        $this->post('/login', ['email' => $user->email, 'password' => 'secret-pass'])->assertRedirect('/');
        $this->assertAuthenticatedAs($user);
    }

    // Older database drivers return numbers as text; the section must show on the own profile there too.
    public function test_profile_shows_passkeys_only_to_their_owner(): void
    {
        Schema::create('membership_categories', function (Blueprint $t) { $t->id(); $t->string('category_name')->nullable(); $t->timestamps(); });
        Schema::create('membership_payments', function (Blueprint $t) { $t->id(); $t->foreignId('member_id'); $t->integer('payment_year'); $t->integer('payment_month'); $t->timestamps(); });
        Schema::table('members', function (Blueprint $t) { $t->foreignId('category_id')->nullable(); $t->date('date_of_birth')->nullable(); });
        \DB::connection()->getPdo()->setAttribute(\PDO::ATTR_STRINGIFY_FETCHES, true);

        $owner = $this->user();
        $this->passkeyFor($owner);
        $url = '/members/' . $owner->member->id;

        $this->actingAs($owner->fresh())->get($url)->assertOk()
            ->assertInertia(fn ($p) => $p->where('passkeys.0.name', 'iPhone')->where('member.user_id', $owner->id));

        $coach = User::factory()->create(['role_id' => Role::create(['name' => 'coach'])->id]);
        $this->actingAs($coach->fresh())->get($url)->assertOk()->assertInertia(fn ($p) => $p->where('passkeys', null));
    }
}
