<?php

namespace Database\Seeders;

use App\Models\Person;
use App\Models\User;
use Illuminate\Database\Seeder;

class PersonSeeder extends Seeder
{
    /**
     * Seed sample split-bill contacts for the development user.
     */
    public function run(): void
    {
        $user = User::query()->where('email', 'twogo@gmail.com')->first();

        if (! $user) {
            return;
        }

        $contacts = [
            ['name' => 'Dimas Aditya', 'notes' => 'Teman kantor & kopi sore'],
            ['name' => 'Nadia Putri', 'notes' => 'Grup makan siang'],
            ['name' => 'Bima Sakti', 'notes' => 'Patungan badminton'],
        ];

        foreach ($contacts as $contact) {
            Person::query()->firstOrCreate(
                ['user_id' => $user->id, 'name' => $contact['name']],
                ['notes' => $contact['notes']],
            );
        }
    }
}
