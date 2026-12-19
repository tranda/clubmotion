<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

// Passkeys (Face ID, fingerprint, device PIN) users sign in with instead of a password.
// Only the public key is stored; the private key never leaves the user's device.
return new class extends Migration
{
    public function up()
    {
        if (Schema::hasTable('passkeys')) return;

        Schema::create('passkeys', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained('users')->cascadeOnDelete();
            $table->string('name', 100);
            $table->text('credential_id'); // base64url, can be longer than a MySQL index allows
            $table->char('credential_hash', 64)->unique(); // sha256 of credential_id
            $table->text('public_key'); // PEM
            $table->unsignedBigInteger('sign_count')->default(0);
            $table->timestamp('last_used_at')->nullable();
            $table->timestamps();
        });
    }

    public function down()
    {
        Schema::dropIfExists('passkeys');
    }
};
