<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

// Coach: below admin and superuser. Trainings (and cancelling them), attendance, members (view only).
return new class extends Migration
{
    public function up()
    {
        if (DB::table('roles')->where('name', 'coach')->exists()) return;

        DB::table('roles')->insert([
            'name' => 'coach',
            'description' => 'Trainings, attendance and members (view only)',
            'created_at' => now(),
            'updated_at' => now(),
        ]);
    }

    public function down()
    {
        $id = DB::table('roles')->where('name', 'coach')->value('id');
        if (!$id) return;
        DB::table('users')->where('role_id', $id)->update(['role_id' => DB::table('roles')->where('name', 'user')->value('id')]);
        DB::table('roles')->where('id', $id)->delete();
    }
};
