<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

// Training schedule: parts of the year (e.g. winter, summer) with their weekly
// training slots, and members' "I'm coming" sign-ups for the next training.
return new class extends Migration
{
    public function up()
    {
        // A part of the year that repeats every year, e.g. Winter 10-01 → 03-31 (may wrap the year end).
        Schema::create('schedule_periods', function (Blueprint $table) {
            $table->id();
            $table->string('name', 100);
            $table->char('start_md', 5); // MM-DD
            $table->char('end_md', 5);   // MM-DD, inclusive
            $table->timestamps();
        });

        // A weekly training in a period: day of week, time and attendance session type.
        Schema::create('schedule_slots', function (Blueprint $table) {
            $table->id();
            $table->foreignId('schedule_period_id')->constrained('schedule_periods')->cascadeOnDelete();
            $table->unsignedTinyInteger('weekday'); // ISO: 1 = Monday … 7 = Sunday
            $table->time('start_time');
            $table->time('end_time')->nullable();
            $table->foreignId('session_type_id')->constrained('session_types')->cascadeOnDelete();
            $table->string('training_type', 20)->nullable(); // water | gym: links to the Trainings content of that day
            $table->string('label', 100)->nullable();
            $table->timestamps();
            $table->index(['schedule_period_id', 'weekday']);
        });

        // "I'm coming": keyed like an attendance session (date + session type).
        Schema::create('training_signups', function (Blueprint $table) {
            $table->id();
            $table->foreignId('member_id')->constrained('members')->cascadeOnDelete();
            $table->date('date');
            $table->foreignId('session_type_id')->constrained('session_types')->cascadeOnDelete();
            $table->foreignId('schedule_slot_id')->nullable()->constrained('schedule_slots')->nullOnDelete();
            $table->timestamps();
            $table->unique(['member_id', 'date', 'session_type_id']);
            $table->index(['date', 'session_type_id']);
        });
    }

    public function down()
    {
        Schema::dropIfExists('training_signups');
        Schema::dropIfExists('schedule_slots');
        Schema::dropIfExists('schedule_periods');
    }
};
