<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

// A member's consent to show their photo, phone and email to other members in the Members directory.
return new class extends Migration
{
    public function up()
    {
        Schema::table('members', function (Blueprint $table) {
            $table->boolean('directory_consent')->default(false);
            $table->timestamp('directory_consent_at')->nullable();
        });
    }

    public function down()
    {
        Schema::table('members', function (Blueprint $table) {
            $table->dropColumn(['directory_consent', 'directory_consent_at']);
        });
    }
};
