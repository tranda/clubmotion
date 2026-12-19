<?php

namespace Tests\Feature;

use App\Models\NewsPost;
use App\Models\Role;
use App\Models\User;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Schema;
use Tests\TestCase;

// The same push notification must not reach members twice.
class NotificationsOnceTest extends TestCase
{
    private User $admin;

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
        Schema::create('members', function (Blueprint $t) { $t->id(); $t->string('name'); $t->boolean('is_active')->default(true); $t->foreignId('user_id')->nullable(); $t->timestamps(); });
        Schema::create('join_requests', function (Blueprint $t) { $t->id(); $t->string('status')->nullable(); $t->timestamps(); });
        (require database_path('migrations/2026_12_15_120000_create_news_tables.php'))->up();

        $this->withoutMiddleware(\App\Http\Middleware\VerifyCsrfToken::class);
        $this->admin = User::factory()->create(['role_id' => Role::create(['name' => 'admin'])->id]);
        Http::fake(['api.onesignal.com/*' => Http::response(['id' => 'x'])]);
    }

    private function newsUpdate(): void
    {
        (require database_path('migrations/2026_12_23_120000_add_notified_at_to_news_posts.php'))->up();
    }

    private function save(int $id, bool $published, bool $notify = true): void
    {
        $this->actingAs($this->admin)->put("/news/$id", ['title' => 'Regatta', 'published' => $published, 'notify' => $notify])->assertRedirect("/news/$id");
    }

    public function test_news_is_announced_once(): void
    {
        $this->newsUpdate();
        $this->actingAs($this->admin)->post('/news', ['title' => 'Regatta', 'published' => true, 'notify' => true])->assertRedirect();
        Http::assertSentCount(1);
        $id = NewsPost::sole()->id;

        $this->save($id, false);
        $this->actingAs($this->admin)->get("/news/$id/edit")->assertInertia(fn ($p) => $p->where('post.notified', true));
        $this->save($id, true);
        Http::assertSentCount(1);
    }

    public function test_news_published_quietly_can_still_be_announced_later(): void
    {
        $this->newsUpdate();
        $this->actingAs($this->admin)->post('/news', ['title' => 'Regatta', 'published' => true, 'notify' => false]);
        Http::assertNothingSent();
        $id = NewsPost::sole()->id;
        $this->save($id, false);
        $this->save($id, true);
        Http::assertSentCount(1);
    }

    public function test_news_works_before_the_database_update_and_old_news_count_as_announced(): void
    {
        $this->actingAs($this->admin)->post('/news', ['title' => 'Regatta', 'published' => true, 'notify' => true])->assertRedirect();
        Http::assertSentCount(1);
        $id = NewsPost::sole()->id;
        $this->actingAs($this->admin)->get("/news/$id/edit")->assertOk();

        $this->newsUpdate();
        $this->save($id, false);
        $this->save($id, true);
        Http::assertSentCount(1);
    }

    public function test_a_cancelled_training_notifies_once_until_it_is_put_back(): void
    {
        Schema::create('session_types', function (Blueprint $t) { $t->id(); $t->string('name'); $t->string('color')->nullable(); $t->timestamps(); });
        Schema::create('attendance_sessions', function (Blueprint $t) { $t->id(); $t->date('date'); $t->foreignId('session_type_id'); $t->timestamps(); $t->unique(['date', 'session_type_id']); });
        (require database_path('migrations/2026_12_13_120000_create_training_schedule_tables.php'))->up();
        Schema::table('training_signups', fn (Blueprint $t) => $t->time('start_time')->nullable());
        (require database_path('migrations/2026_12_18_120000_create_training_cancellations_table.php'))->up();

        $date = now('Europe/Belgrade')->addDays(3);
        DB::table('session_types')->insert(['id' => 1, 'name' => 'Water']);
        DB::table('schedule_periods')->insert(['id' => 1, 'name' => 'All year', 'start_md' => '01-01', 'end_md' => '12-31']);
        DB::table('schedule_slots')->insert(['schedule_period_id' => 1, 'weekday' => $date->isoWeekday(), 'start_time' => '18:00:00', 'end_time' => '19:00:00', 'session_type_id' => 1]);
        $training = ['date' => $date->toDateString(), 'session_type_id' => 1, 'start' => '18:00'];
        $cancel = fn (string $reason) => $this->actingAs($this->admin)->post('/schedule/cancellations', $training + ['reason' => $reason, 'notify_all' => true]);

        $cancel('Wind')->assertSessionHas('success');
        $cancel('Rain')->assertSessionHas('error');
        Http::assertSentCount(1);
        $this->assertSame('Wind', DB::table('training_cancellations')->sole()->reason);

        $this->actingAs($this->admin)->delete('/schedule/cancellations', $training + ['notify' => true, 'notify_all' => true]);
        Http::assertSentCount(2);
        $cancel('Storm')->assertSessionHas('success');
        Http::assertSentCount(3);
    }
}
