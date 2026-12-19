<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Facades\Schema;
use lbuchs\WebAuthn\WebAuthn;

class Passkey extends Model
{
    protected $fillable = ['user_id', 'name', 'credential_id', 'credential_hash', 'public_key', 'sign_count', 'last_used_at'];

    protected $hidden = ['credential_id', 'credential_hash', 'public_key', 'sign_count'];

    protected $casts = [
        'sign_count' => 'integer',
        'last_used_at' => 'datetime',
    ];

    public function user()
    {
        return $this->belongsTo(User::class);
    }

    // False until "composer install" and the database update have been run on the server;
    // passkeys then stay hidden and password sign-in works as before.
    public static function available(): bool
    {
        return class_exists(WebAuthn::class) && Schema::hasTable('passkeys');
    }
}
