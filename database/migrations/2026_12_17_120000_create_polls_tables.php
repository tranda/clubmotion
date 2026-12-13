<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

// Polls. Public polls keep who chose what (poll_votes); anonymous polls keep only the
// counts (poll_options.votes_count) and who has voted (poll_voters), never the link between them.
return new class extends Migration
{
    public function up()
    {
        if (!Schema::hasTable('polls')) {
            Schema::create('polls', function (Blueprint $table) {
                $table->id();
                $table->string('question', 300);
                $table->text('description')->nullable();
                $table->boolean('anonymous')->default(false);
                $table->boolean('multiple')->default(false);
                $table->timestamp('closes_at')->nullable();
                $table->timestamp('closed_at')->nullable();
                $table->unsignedBigInteger('created_by')->nullable();
                $table->timestamps();
            });
        }

        if (!Schema::hasTable('poll_options')) {
            Schema::create('poll_options', function (Blueprint $table) {
                $table->id();
                $table->foreignId('poll_id')->constrained('polls')->cascadeOnDelete();
                $table->string('label', 200);
                $table->unsignedSmallInteger('sort_order')->default(0);
                $table->unsignedInteger('votes_count')->default(0);
            });
        }

        if (!Schema::hasTable('poll_voters')) {
            Schema::create('poll_voters', function (Blueprint $table) {
                $table->id();
                $table->foreignId('poll_id')->constrained('polls')->cascadeOnDelete();
                $table->unsignedBigInteger('member_id');
                $table->unique(['poll_id', 'member_id']);
            });
        }

        if (!Schema::hasTable('poll_votes')) {
            Schema::create('poll_votes', function (Blueprint $table) {
                $table->id();
                $table->foreignId('poll_id')->constrained('polls')->cascadeOnDelete();
                $table->foreignId('poll_option_id')->constrained('poll_options')->cascadeOnDelete();
                $table->unsignedBigInteger('member_id');
                $table->unique(['poll_option_id', 'member_id']);
                $table->index(['poll_id', 'member_id']);
            });
        }
    }

    public function down()
    {
        Schema::dropIfExists('poll_votes');
        Schema::dropIfExists('poll_voters');
        Schema::dropIfExists('poll_options');
        Schema::dropIfExists('polls');
    }
};
