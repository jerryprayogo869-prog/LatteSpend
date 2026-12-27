<?php

namespace Database\Seeders;

use App\Models\User;
use App\Services\CategoryService;
use Illuminate\Database\Seeder;

class CategorySeeder extends Seeder
{
    /**
     * Seed default income and expense categories for the development user.
     */
    public function run(CategoryService $categoryService): void
    {
        $user = User::query()->where('email', 'twogo@gmail.com')->first();

        if (! $user) {
            return;
        }

        $categoryService->seedDefaultsForUser($user);
    }
}
