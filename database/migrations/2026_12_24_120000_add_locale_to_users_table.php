<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

// The language the user picked; empty = the browser's choice or English.
return new class extends Migration
{
    public function up()
    {
        if (Schema::hasColumn('users', 'locale')) return;

        Schema::table('users', function (Blueprint $table) {
            $table->string('locale', 5)->nullable();
        });
    }

    public function down()
    {
        if (!Schema::hasColumn('users', 'locale')) return;

        Schema::table('users', function (Blueprint $table) {
            $table->dropColumn('locale');
        });
    }
};
