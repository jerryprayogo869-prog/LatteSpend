<?php

namespace Database\Seeders;

use App\Models\User;
use App\Services\AccountService;
use Illuminate\Database\Seeder;

class AccountSeeder extends Seeder
{
    /**
     * Seed starter accounts with opening-balance transactions for the development user.
     */
    public function run(AccountService $accountService): void
    {
        $user = User::query()->where('email', 'twogo@gmail.com')->first();

        if (! $user || $user->accounts()->exists()) {
            return;
        }

        $defaults = [
            ['name' => 'myBCA', 'type' => 'bank', 'currency_code' => 'IDR', 'opening_balance' => 8500000],
            ['name' => 'GoPay', 'type' => 'e_wallet', 'currency_code' => 'IDR', 'opening_balance' => 1200000],
            ['name' => 'Cash', 'type' => 'cash', 'currency_code' => 'IDR', 'opening_balance' => 650000],
        ];

        $openingDate = now()->subMonth()->startOfMonth()->toDateString();

        foreach ($defaults as $accountData) {
            $accountService->create($user, [
                ...$accountData,
                'opening_date' => $openingDate,
            ]);
        }
    }
}
