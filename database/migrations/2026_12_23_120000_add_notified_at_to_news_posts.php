<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

// When the push notification of a news post was sent, so it is never sent twice
// (e.g. when the post is unpublished and published again).
return new class extends Migration
{
    public function up()
    {
        if (!Schema::hasTable('news_posts') || Schema::hasColumn('news_posts', 'notified_at')) return;

        Schema::table('news_posts', function (Blueprint $table) {
            $table->timestamp('notified_at')->nullable();
        });
        // News published before this update count as already announced.
        DB::table('news_posts')->whereNotNull('published_at')->update(['notified_at' => DB::raw('published_at')]);
    }

    public function down()
    {
        if (!Schema::hasTable('news_posts') || !Schema::hasColumn('news_posts', 'notified_at')) return;

        Schema::table('news_posts', function (Blueprint $table) {
            $table->dropColumn('notified_at');
        });
    }
};
