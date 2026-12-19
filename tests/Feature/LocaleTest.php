<?php

namespace Tests\Feature;

use App\Models\Role;
use App\Models\User;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Schema;
use Tests\TestCase;

// English is the default; a user can switch the app to Serbian.
class LocaleTest extends TestCase
{
    protected function setUp(): void
    {
        parent::setUp();
        config(['database.default' => 'sqlite', 'database.connections.sqlite.database' => ':memory:']);
        config(['services.onesignal.app_id' => 'app', 'services.onesignal.rest_api_key' => 'key']);
        DB::purge('sqlite');

        Schema::create('roles', function (Blueprint $t) { $t->id(); $t->string('name')->unique(); $t->string('description')->nullable(); $t->timestamps(); });
        Schema::create('users', function (Blueprint $t) {
            $t->id(); $t->string('name'); $t->string('email')->unique(); $t->timestamp('email_verified_at')->nullable();
            $t->string('password'); $t->rememberToken(); $t->foreignId('role_id')->nullable(); $t->timestamps();
        });
        Schema::create('members', function (Blueprint $t) { $t->id(); $t->string('name'); $t->string('email')->nullable(); $t->boolean('is_active')->default(true); $t->foreignId('user_id')->nullable(); $t->timestamps(); });
        Schema::create('join_requests', function (Blueprint $t) { $t->id(); $t->string('status')->nullable(); $t->timestamps(); });

        $this->withoutMiddleware(\App\Http\Middleware\VerifyCsrfToken::class);
        Http::fake(['api.onesignal.com/*' => Http::response(['id' => 'x'])]);
    }

    private function user(string $role = 'user'): User
    {
        return User::factory()->create(['role_id' => Role::firstOrCreate(['name' => $role])->id]);
    }

    private function migrate(): void
    {
        (require database_path('migrations/2026_12_24_120000_add_locale_to_users_table.php'))->up();
    }

    public function test_english_is_the_default(): void
    {
        $this->get('/login')->assertOk()->assertSee('<html lang="en" translate="no" class="notranslate">', false)->assertSee('<meta name="google" content="notranslate">', false)->assertDontSee('/i18n/', false)
            ->assertInertia(fn ($p) => $p->where('locale', 'en'));
        $this->post('/login', ['email' => 'no@example.com', 'password' => 'x'])
            ->assertSessionHasErrors(['email' => 'No account found with this email address.']);
    }

    public function test_a_guest_can_switch_to_serbian(): void
    {
        $this->from('/login')->post('/locale', ['locale' => 'sr'])->assertRedirect('/login')->assertCookie('locale', 'sr');

        $this->withCookie('locale', 'sr')->get('/login')->assertSee('<html lang="sr" translate="no"', false)->assertSee('/i18n/sr?v=', false);
        $this->withCookie('locale', 'sr')->post('/login', ['email' => 'no@example.com', 'password' => 'x'])
            ->assertSessionHasErrors(['email' => 'Nema naloga sa ovom email adresom.']);
        $this->withCookie('locale', 'sr')->post('/login', ['email' => 'no@example.com'])
            ->assertSessionHasErrors(['password' => 'Polje „lozinka“ je obavezno.']);
    }

    public function test_the_choice_is_kept_on_the_account(): void
    {
        $this->migrate();
        $user = $this->user();
        $this->actingAs($user)->post('/locale', ['locale' => 'sr'])->assertRedirect();
        $this->assertSame('sr', $user->fresh()->locale);

        // Another device, whose cookie says English: the account's choice wins.
        $this->withCookie('locale', 'en')->actingAs($user->fresh())->get('/forgot-password')->assertInertia(fn ($p) => $p->where('locale', 'sr'));
    }

    public function test_it_works_before_the_database_update_and_refuses_other_languages(): void
    {
        $user = $this->user();
        $this->actingAs($user)->post('/locale', ['locale' => 'sr'])->assertRedirect()->assertCookie('locale', 'sr');
        $this->actingAs($user)->post('/locale', ['locale' => 'de'])->assertSessionHasErrors('locale');
        $this->withCookie('locale', '../en')->actingAs($user)->get('/forgot-password')->assertOk()->assertInertia(fn ($p) => $p->where('locale', 'en'));
    }

    public function test_the_dictionary_is_served_as_a_cacheable_script_without_cookies(): void
    {
        $response = $this->get('/i18n/sr')->assertOk()->assertHeader('Content-Type', 'application/javascript; charset=utf-8');
        $this->assertStringContainsString('immutable', $response->headers->get('Cache-Control'));
        $this->assertSame([], $response->headers->getCookies());
        $json = json_decode(preg_replace('/^window\.__i18n = |;$/', '', $response->getContent()), true);
        $this->assertSame('sr', $json['locale']);
        $this->assertSame('Sačuvaj', $json['messages']['Save']);

        $this->get('/i18n/xx')->assertNotFound();
    }

    public function test_notifications_go_out_in_both_languages_but_user_text_stays_as_written(): void
    {
        foreach (['session_types' => fn (Blueprint $t) => [$t->id(), $t->string('name'), $t->string('color')->nullable(), $t->timestamps()]] as $name => $columns) {
            Schema::create($name, function (Blueprint $t) use ($columns) { $columns($t); });
        }
        Schema::create('attendance_sessions', function (Blueprint $t) { $t->id(); $t->date('date'); $t->foreignId('session_type_id'); $t->timestamps(); $t->unique(['date', 'session_type_id']); });
        (require database_path('migrations/2026_12_13_120000_create_training_schedule_tables.php'))->up();
        Schema::table('training_signups', fn (Blueprint $t) => $t->time('start_time')->nullable());
        (require database_path('migrations/2026_12_18_120000_create_training_cancellations_table.php'))->up();
        $date = now('Europe/Belgrade')->addDays(3);
        DB::table('session_types')->insert(['id' => 1, 'name' => 'Water']);
        DB::table('schedule_periods')->insert(['id' => 1, 'name' => 'All year', 'start_md' => '01-01', 'end_md' => '12-31']);
        DB::table('schedule_slots')->insert(['schedule_period_id' => 1, 'weekday' => $date->isoWeekday(), 'start_time' => '18:00:00', 'end_time' => '19:00:00', 'session_type_id' => 1]);

        $this->actingAs($this->user('admin'))->post('/schedule/cancellations', [
            'date' => $date->toDateString(), 'session_type_id' => 1, 'start' => '18:00', 'reason' => 'Jak vetar', 'notify_all' => true,
        ])->assertSessionHas('success', 'The training is cancelled.');

        $day = $date->copy()->locale('sr_Latn')->translatedFormat('D j. M');
        Http::assertSent(fn ($r) => $r['headings'] === ['en' => 'Training cancelled', 'sr' => 'Trening je otkazan']
            && $r['contents'] === ['en' => $date->format('D j M') . ', 18:00 – Jak vetar', 'sr' => "$day, 18:00 – Jak vetar"]);
        $this->assertMatchesRegularExpression('/^\p{Latin}+\.? \d+\. \p{Latin}+\.?$/u', $day);
        $this->assertSame('en', app()->getLocale());
    }

    // Every translation has the same :placeholders as the English text and three plural forms.
    public function test_serbian_translations_are_consistent(): void
    {
        $messages = json_decode(file_get_contents(lang_path('sr.json')), true);
        $placeholders = function (string $s) { preg_match_all('/:[a-z_]+/', $s, $m); $u = array_unique($m[0]); sort($u); return $u; };
        foreach ($messages as $en => $sr) {
            $this->assertSame($placeholders($en), $placeholders($sr), $en);
            $this->assertNotSame('', $sr, $en);
            if (str_contains($en, '|')) $this->assertCount(3, explode('|', $sr), $en);
        }
        $this->assertSame('3 dolaze', trans_choice(':count coming|:count coming', 3, [], 'sr'));
        $this->assertSame('5 dolazi', trans_choice(':count coming|:count coming', 5, [], 'sr'));
    }
}
