<?php

namespace Database\Seeders;

use App\Models\User;
use Illuminate\Database\Seeder;

class UserSeeder extends Seeder
{
    /**
     * Seed the default development user.
     */
    public function run(): void
    {
        // Use updateOrCreate keyed by email so re-running the seeder stays idempotent
        // and relies on the User model's hashed cast to hash the plaintext password.
        User::query()->updateOrCreate(
            ['email' => 'twogo@gmail.com'],
            [
                'name' => 'TwoGo',
                'password' => '12345678',
            ]
        );
    }
}
