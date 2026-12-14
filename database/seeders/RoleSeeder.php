<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use App\Models\Role;

class RoleSeeder extends Seeder
{
    public function run()
    {
        $roles = [
            ['name' => 'admin', 'description' => 'Full system access'],
            ['name' => 'superuser', 'description' => 'Advanced system access'],
            ['name' => 'user', 'description' => 'Standard user access'],
            ['name' => 'coach', 'description' => 'Trainings, attendance and members (view only)'],
        ];

        foreach ($roles as $role) {
            Role::firstOrCreate(
                ['name' => $role['name']],
                ['description' => $role['description']]
            );
        }
    }
}