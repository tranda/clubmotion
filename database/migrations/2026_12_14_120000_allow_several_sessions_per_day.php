<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

// Several trainings of the same type on one day: an attendance session gets an optional
// start time, and an "I'm coming" sign-up is for the training that starts at that time.
return new class extends Migration
{
    public function up()
    {
        Schema::table('attendance_sessions', function (Blueprint $table) {
            $table->time('start_time')->nullable()->after('date');
            $table->index(['date', 'session_type_id']); // replaces the unique index below
        });
        // The unique index may be missing on a server whose table was made by hand.
        if ($this->indexExists('attendance_sessions', 'attendance_sessions_date_session_type_id_unique')) {
            Schema::table('attendance_sessions', function (Blueprint $table) {
                $table->dropUnique(['date', 'session_type_id']);
            });
        }

        Schema::table('training_signups', function (Blueprint $table) {
            $table->time('start_time')->nullable()->after('session_type_id');
        });
        // Sign-ups made before this update: take the time from their schedule slot.
        DB::table('training_signups')->whereNull('start_time')->whereNotNull('schedule_slot_id')->orderBy('id')
            ->each(function ($s) {
                $time = DB::table('schedule_slots')->where('id', $s->schedule_slot_id)->value('start_time');
                if ($time) DB::table('training_signups')->where('id', $s->id)->update(['start_time' => $time]);
            });
        Schema::table('training_signups', function (Blueprint $table) {
            // New unique index first: it also serves the member_id foreign key.
            $table->unique(['member_id', 'date', 'session_type_id', 'start_time'], 'training_signups_member_training_unique');
        });
        if ($this->indexExists('training_signups', 'training_signups_member_id_date_session_type_id_unique')) {
            Schema::table('training_signups', function (Blueprint $table) {
                $table->dropUnique(['member_id', 'date', 'session_type_id']);
            });
        }
    }

    private function indexExists(string $table, string $index): bool
    {
        if (DB::getDriverName() === 'sqlite') {
            return collect(DB::select("PRAGMA index_list($table)"))->contains('name', $index);
        }
        return count(DB::select("SHOW INDEX FROM `$table` WHERE Key_name = ?", [$index])) > 0;
    }

    public function down()
    {
        Schema::table('training_signups', function (Blueprint $table) {
            $table->unique(['member_id', 'date', 'session_type_id']);
        });
        Schema::table('training_signups', function (Blueprint $table) {
            $table->dropUnique('training_signups_member_training_unique');
            $table->dropColumn('start_time');
        });

        Schema::table('attendance_sessions', function (Blueprint $table) {
            $table->unique(['date', 'session_type_id']);
        });
        Schema::table('attendance_sessions', function (Blueprint $table) {
            $table->dropIndex(['date', 'session_type_id']);
            $table->dropColumn('start_time');
        });
    }
};
