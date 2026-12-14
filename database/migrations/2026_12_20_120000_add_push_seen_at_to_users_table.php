<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

// When a user's app last reported an active push subscription (any device), so the
// "Turn on notifications" banner isn't shown to them in a browser tab opened from a link.
return new class extends Migration
{
    public function up()
    {
        if (Schema::hasColumn('users', 'push_seen_at')) return;

        Schema::table('users', function (Blueprint $table) {
            $table->timestamp('push_seen_at')->nullable();
        });
    }

    public function down()
    {
        if (!Schema::hasColumn('users', 'push_seen_at')) return;

        Schema::table('users', function (Blueprint $table) {
            $table->dropColumn('push_seen_at');
        });
    }
};
