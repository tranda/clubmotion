<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

// Club news written by admins; images pasted into a post are kept in news_files.
return new class extends Migration
{
    public function up()
    {
        if (!Schema::hasTable('news_posts')) {
            Schema::create('news_posts', function (Blueprint $table) {
                $table->id();
                $table->string('title', 200);
                $table->longText('body')->nullable();      // editor document (JSON as text)
                $table->text('body_text')->nullable();     // plain text, for excerpts and push
                $table->timestamp('published_at')->nullable()->index(); // null = draft
                $table->unsignedBigInteger('author_id')->nullable();
                $table->timestamps();
            });
        }

        if (!Schema::hasTable('news_files')) {
            Schema::create('news_files', function (Blueprint $table) {
                $table->id();
                $table->unsignedBigInteger('news_post_id')->nullable()->index();
                $table->string('original_name', 255);
                $table->string('path', 255);
                $table->string('mime', 100)->nullable();
                $table->unsignedInteger('size')->default(0);
                $table->unsignedBigInteger('uploaded_by')->nullable();
                $table->timestamps();
            });
        }
    }

    public function down()
    {
        Schema::dropIfExists('news_files');
        Schema::dropIfExists('news_posts');
    }
};
