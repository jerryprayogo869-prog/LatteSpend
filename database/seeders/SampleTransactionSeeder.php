<?php

namespace Database\Seeders;

use App\Models\Debt;
use App\Models\Transaction;
use App\Models\User;
use App\Services\DebtService;
use App\Services\SplitBillService;
use App\Services\TransactionService;
use Illuminate\Database\Seeder;

class SampleTransactionSeeder extends Seeder
{
    /**
     * Seed realistic income, expense, transfer, itemized receipt, split bill, and debt records.
     */
    public function run(
        TransactionService $transactionService,
        SplitBillService $splitBillService,
        DebtService $debtService,
    ): void {
        $user = User::query()->where('email', 'twogo@gmail.com')->first();

        if (! $user) {
            return;
        }

        // Skip if non-opening transactions already exist so repeated seeding stays idempotent.
        $hasSampleTransactions = $user->transactions()
            ->where('classification', '!=', Transaction::CLASSIFICATION_OPENING_BALANCE)
            ->exists();

        if ($hasSampleTransactions) {
            return;
        }

        $accounts = $user->accounts()->get()->keyBy('name');
        $categories = $user->categories()->get()->keyBy('name');
        $people = $user->people()->get()->keyBy('name');

        $bca = $accounts->get('myBCA');
        $gopay = $accounts->get('GoPay');
        $cash = $accounts->get('Cash');

        if (! $bca || ! $gopay || ! $cash) {
            return;
        }

        $currentMonth = now()->startOfMonth();
        $previousMonth = now()->subMonth()->startOfMonth();

        // Previous month cashflow for 6-month trend comparisons
        $transactionService->create($user, [
            'classification' => Transaction::CLASSIFICATION_INCOME,
            'account_id' => $bca->id,
            'category_id' => $categories->get('Gaji')?->id,
            'total_amount' => 11500000,
            'date' => $previousMonth->copy()->addDays(1)->toDateString(),
            'description' => 'Gaji Bulanan',
        ]);

        $transactionService->create($user, [
            'classification' => Transaction::CLASSIFICATION_EXPENSE,
            'account_id' => $bca->id,
            'category_id' => $categories->get('Tagihan & Utilitas')?->id,
            'total_amount' => 1250000,
            'date' => $previousMonth->copy()->addDays(5)->toDateString(),
            'description' => 'Listrik & Internet bulan lalu',
        ]);

        $transactionService->create($user, [
            'classification' => Transaction::CLASSIFICATION_EXPENSE,
            'account_id' => $gopay->id,
            'category_id' => $categories->get('Makan & Kopi')?->id,
            'total_amount' => 1850000,
            'date' => $previousMonth->copy()->addDays(12)->toDateString(),
            'description' => 'Makan & kopi bulan lalu',
        ]);

        // Current month income, expenses, and internal transfer
        $transactionService->create($user, [
            'classification' => Transaction::CLASSIFICATION_INCOME,
            'account_id' => $bca->id,
            'category_id' => $categories->get('Gaji')?->id,
            'total_amount' => 12500000,
            'date' => $currentMonth->copy()->addDays(0)->toDateString(),
            'description' => 'Gaji Bulanan - PT Teknologi Nusantara',
        ]);

        $transactionService->createTransfer($user, [
            'account_id' => $bca->id,
            'destination_account_id' => $gopay->id,
            'amount' => 1000000,
            'date' => $currentMonth->copy()->addDays(1)->toDateString(),
            'description' => 'Top up GoPay',
        ]);

        $transactionService->create($user, [
            'classification' => Transaction::CLASSIFICATION_EXPENSE,
            'account_id' => $bca->id,
            'category_id' => $categories->get('Tagihan & Utilitas')?->id,
            'total_amount' => 650000,
            'date' => $currentMonth->copy()->addDays(2)->toDateString(),
            'description' => 'PLN Token & Biznet Home',
        ]);

        $transactionService->create($user, [
            'classification' => Transaction::CLASSIFICATION_EXPENSE,
            'account_id' => $gopay->id,
            'category_id' => $categories->get('Transportasi')?->id,
            'total_amount' => 380000,
            'date' => $currentMonth->copy()->addDays(3)->toDateString(),
            'description' => 'MRT Jakarta & GoRide mingguan',
        ]);

        // Itemized multi-category OCR receipt example
        $transactionService->create($user, [
            'classification' => Transaction::CLASSIFICATION_EXPENSE,
            'account_id' => $bca->id,
            'category_id' => $categories->get('Belanja')?->id,
            'tax_amount' => 25000,
            'service_amount' => 0,
            'total_amount' => 270000,
            'date' => $currentMonth->copy()->addDays(4)->toDateString(),
            'description' => 'Superindo Supermarket',
            'source' => 'ocr',
            'items' => [
                [
                    'item_name' => 'Beras & Bahan Masak',
                    'category_id' => $categories->get('Makan & Kopi')?->id,
                    'quantity' => 1,
                    'price' => 165000,
                ],
                [
                    'item_name' => 'Sabun & Kebutuhan Rumah',
                    'category_id' => $categories->get('Belanja')?->id,
                    'quantity' => 1,
                    'price' => 80000,
                ],
            ],
        ]);

        // Split bill example matching the ERD Budi/Self proportional tax + service formula
        $dimas = $people->get('Dimas Aditya');
        $nadia = $people->get('Nadia Putri');

        if ($dimas) {
            $splitBillService->createSplitTransaction($user, [
                'account_id' => $gopay->id,
                'category_id' => $categories->get('Makan & Kopi')?->id,
                'tax_amount' => 10000,
                'service_amount' => 5000,
                'total_amount' => 115000,
                'date' => $currentMonth->copy()->addDays(5)->toDateString(),
                'description' => 'Kopitiam Nongkrong bareng Dimas',
                'source' => 'ocr_split',
                'items' => [
                    [
                        'item_name' => 'Kopi Susu Gula Aren',
                        'category_id' => $categories->get('Makan & Kopi')?->id,
                        'quantity' => 1,
                        'price' => 40000,
                        'allocations' => [],
                    ],
                    [
                        'item_name' => 'Nasi Goreng Spesial',
                        'category_id' => $categories->get('Makan & Kopi')?->id,
                        'quantity' => 1,
                        'price' => 60000,
                        'allocations' => [
                            ['person_id' => $dimas->id, 'allocated_amount' => 60000],
                        ],
                    ],
                ],
            ]);
        }

        if ($nadia && ! $user->debts()->where('person_id', $nadia->id)->exists()) {
            $debtService->create($user, [
                'person_id' => $nadia->id,
                'type' => Debt::TYPE_PAYABLE,
                'amount' => 85000,
                'currency_code' => 'IDR',
                'debt_date' => $currentMonth->copy()->addDays(3)->toDateString(),
                'description' => 'Talangan tiket bioskop IMAX',
            ]);
        }
    }
}
