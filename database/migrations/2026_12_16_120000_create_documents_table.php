<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;

// Club documents (forms, statute) that members download. Starts with the
// documents from motion.rs/dokumenta and motion.rs/statut, bundled in database/documents.
return new class extends Migration
{
    private const BUNDLED = [
        ['molba-za-prijem-u-klub-motion.pdf', 'Molba za prijem u klub Motion'],
        ['pristupnica.pdf', 'Pristupnica'],
        ['izjava-clana-kluba-motion.pdf', 'Izjava člana kluba Motion'],
        ['zahtev-za-licenciranje-sportista.pdf', 'Zahtev za registraciju i licenciranje sportista'],
        ['statut-motion.pdf', 'Statut kluba'],
    ];

    public function up()
    {
        if (Schema::hasTable('documents')) return;

        Schema::create('documents', function (Blueprint $table) {
            $table->id();
            $table->string('title', 200);
            $table->text('description')->nullable();
            $table->string('original_name', 255);
            $table->string('path', 255);
            $table->string('mime', 100)->nullable();
            $table->unsignedInteger('size')->default(0);
            $table->unsignedInteger('sort_order')->default(0);
            $table->unsignedBigInteger('uploaded_by')->nullable();
            $table->timestamps();
        });

        $disk = Storage::disk('local');
        foreach (self::BUNDLED as $i => [$file, $title]) {
            $source = database_path('documents/' . $file);
            if (!is_file($source)) continue;
            $path = 'documents/' . Str::random(40) . '.pdf';
            $disk->put($path, file_get_contents($source));
            DB::table('documents')->insert([
                'title' => $title,
                'original_name' => $file,
                'path' => $path,
                'mime' => 'application/pdf',
                'size' => filesize($source),
                'sort_order' => $i + 1,
                'created_at' => now(),
                'updated_at' => now(),
            ]);
        }
    }

    public function down()
    {
        if (Schema::hasTable('documents')) {
            $disk = Storage::disk('local');
            foreach (DB::table('documents')->pluck('path') as $path) {
                $disk->delete($path);
            }
        }
        Schema::dropIfExists('documents');
    }
};
