<?php

namespace Database\Seeders;

use App\Models\QuickTemplate;
use App\Models\User;
use Illuminate\Database\Seeder;

class QuickTemplateSeeder extends Seeder
{
    /**
     * Seed starter quick-add templates for the development user.
     */
    public function run(): void
    {
        $user = User::query()->where('email', 'twogo@gmail.com')->first();

        if (! $user) {
            return;
        }

        $accounts = $user->accounts()->get()->keyBy('name');
        $categories = $user->categories()->get()->keyBy('name');

        $templates = [
            [
                'name' => 'Kopi Pagi',
                'icon' => '☕',
                'amount' => 32000,
                'category' => 'Makan & Kopi',
                'account' => 'GoPay',
                'description' => 'Iced Aren Latte pagi',
            ],
            [
                'name' => 'Makan Siang',
                'icon' => '🍱',
                'amount' => 45000,
                'category' => 'Makan & Kopi',
                'account' => 'GoPay',
                'description' => 'Makan siang hari kerja',
            ],
            [
                'name' => 'Internet & Listrik',
                'icon' => '💡',
                'amount' => 485000,
                'category' => 'Tagihan & Utilitas',
                'account' => 'myBCA',
                'description' => 'Tagihan bulanan rutin',
            ],
        ];

        foreach ($templates as $tpl) {
            QuickTemplate::query()->firstOrCreate(
                ['user_id' => $user->id, 'name' => $tpl['name']],
                [
                    'icon' => $tpl['icon'],
                    'amount' => $tpl['amount'],
                    'currency_code' => 'IDR',
                    'category_id' => $categories->get($tpl['category'])?->id,
                    'account_id' => $accounts->get($tpl['account'])?->id,
                    'description' => $tpl['description'],
                ],
            );
        }
    }
}
