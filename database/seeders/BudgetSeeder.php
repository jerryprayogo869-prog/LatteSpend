<?php

namespace Database\Seeders;

use App\Models\Budget;
use App\Models\User;
use Illuminate\Database\Seeder;

class BudgetSeeder extends Seeder
{
    /**
     * Seed starter monthly budgets for the development user.
     */
    public function run(): void
    {
        $user = User::query()->where('email', 'twogo@gmail.com')->first();

        if (! $user) {
            return;
        }

        $limits = [
            'Makan & Kopi' => 2500000,
            'Transportasi' => 1000000,
            'Tagihan & Utilitas' => 1500000,
            'Belanja' => 1200000,
            'Hiburan' => 750000,
        ];

        $categories = $user->categories()->where('type', 'expense')->get()->keyBy('name');
        $month = now()->month;
        $year = now()->year;

        foreach ($limits as $name => $amount) {
            $category = $categories->get($name);

            if (! $category) {
                continue;
            }

            Budget::query()->firstOrCreate(
                [
                    'user_id' => $user->id,
                    'category_id' => $category->id,
                    'month' => $month,
                    'year' => $year,
                    'currency_code' => 'IDR',
                ],
                [
                    'amount' => $amount,
                ],
            );
        }
    }
}
