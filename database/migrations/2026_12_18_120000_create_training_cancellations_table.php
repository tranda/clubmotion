<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

// One cancelled training of the weekly schedule (e.g. bad weather), by date, type and start time.
return new class extends Migration
{
    public function up()
    {
        if (Schema::hasTable('training_cancellations')) return;

        Schema::create('training_cancellations', function (Blueprint $table) {
            $table->id();
            $table->date('date');
            $table->unsignedBigInteger('session_type_id');
            $table->time('start_time');
            $table->string('reason', 200)->nullable();
            $table->unsignedBigInteger('cancelled_by')->nullable();
            $table->timestamps();
            $table->unique(['date', 'session_type_id', 'start_time'], 'training_cancellations_unique');
        });
    }

    public function down()
    {
        Schema::dropIfExists('training_cancellations');
    }
};
