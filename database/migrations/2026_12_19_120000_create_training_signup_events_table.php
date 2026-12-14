<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

// History of "I'm coming" sign-ups and withdrawals, per training (date, type, start time).
return new class extends Migration
{
    public function up()
    {
        if (Schema::hasTable('training_signup_events')) return;

        Schema::create('training_signup_events', function (Blueprint $table) {
            $table->id();
            $table->date('date');
            $table->unsignedBigInteger('session_type_id');
            $table->time('start_time');
            $table->unsignedBigInteger('member_id');
            $table->string('action', 10); // in | out
            $table->unsignedBigInteger('user_id')->nullable();
            $table->timestamps();
            $table->index(['date', 'session_type_id', 'start_time'], 'training_signup_events_training');
        });
    }

    public function down()
    {
        Schema::dropIfExists('training_signup_events');
    }
};
