<?php

namespace Tests\Feature;

use App\Models\Category;
use App\Models\Debt;
use App\Models\Person;
use App\Models\Transaction;
use App\Models\User;
use App\Services\AccountBalanceService;
use App\Services\AccountService;
use App\Services\DebtService;
use App\Services\SplitBillService;
use App\Services\TransactionService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Validation\ValidationException;
use Tests\TestCase;

class SplitBillAndDebtsTest extends TestCase
{
    use RefreshDatabase;

    public function test_split_bill_creates_receivable_and_settlement_uses_other_classification(): void
    {
        $user = User::factory()->create();
        $gopay = app(AccountService::class)->create($user, [
            'name' => 'GoPay',
            'type' => 'e_wallet',
            'currency_code' => 'IDR',
            'opening_balance' => 200000,
        ]);
        $category = Category::factory()->for($user)->create(['type' => 'expense']);
        $budi = Person::factory()->for($user)->create(['name' => 'Budi']);

        $tx = app(SplitBillService::class)->createSplitTransaction($user, [
            'account_id' => $gopay->id,
            'category_id' => $category->id,
            'tax_amount' => 10000,
            'service_amount' => 5000,
            'total_amount' => 115000,
            'date' => '2026-12-21',
            'description' => 'Kopitiam',
            'items' => [
                [
                    'item_name' => 'Kopi',
                    'category_id' => $category->id,
                    'quantity' => 1,
                    'price' => 40000,
                    'allocations' => [],
                ],
                [
                    'item_name' => 'Nasi Goreng',
                    'category_id' => $category->id,
                    'quantity' => 1,
                    'price' => 60000,
                    'allocations' => [
                        ['person_id' => $budi->id, 'allocated_amount' => 60000],
                    ],
                ],
            ],
        ]);

        $debt = Debt::query()->where('source_transaction_id', $tx->id)->firstOrFail();
        $this->assertSame('69000.0000', $debt->amount);

        // Guard: deleting a transaction with linked split bill receivables must fail.
        try {
            app(TransactionService::class)->delete($tx);
            $this->fail('Expected ValidationException when deleting split-bill transaction.');
        } catch (ValidationException) {
            $this->assertDatabaseHas('transactions', ['id' => $tx->id]);
        }

        // Partial settlement then full settlement
        $debtService = app(DebtService::class);
        $settlement = $debtService->settle($user, $debt, [
            'amount' => 30000,
            'account_id' => $gopay->id,
            'date' => '2026-12-22',
        ]);

        $this->assertSame(Transaction::CLASSIFICATION_OTHER, $settlement->transaction->classification);
        $this->assertSame(Debt::STATUS_PARTIAL, $debt->refresh()->status);
        $this->assertSame('39000.0000', $debtService->remainingAmount($debt));

        // 200000 - 115000 + 30000 = 115000
        $this->assertSame('115000.0000', app(AccountBalanceService::class)->balanceForAccount($gopay));

        // Write-off remaining balance without creating a transaction
        $closure = $debtService->close($debt, 'Rounded off');
        $this->assertSame('39000.0000', $closure->amount_written_off);
        $this->assertSame(Debt::STATUS_CLOSED, $debt->refresh()->status);
    }
}
