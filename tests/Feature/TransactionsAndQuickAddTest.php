<?php

namespace Tests\Feature;

use App\Models\Category;
use App\Models\QuickTemplate;
use App\Models\Transaction;
use App\Models\User;
use App\Services\AccountBalanceService;
use App\Services\AccountService;
use App\Services\QuickTemplateService;
use App\Services\TransactionService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class TransactionsAndQuickAddTest extends TestCase
{
    use RefreshDatabase;

    public function test_internal_transfer_moves_funds_without_changing_net_worth(): void
    {
        $user = User::factory()->create();
        $accountService = app(AccountService::class);
        $transactionService = app(TransactionService::class);
        $balanceService = app(AccountBalanceService::class);

        $bca = $accountService->create($user, [
            'name' => 'BCA',
            'type' => 'bank',
            'currency_code' => 'IDR',
            'opening_balance' => 1000000,
        ]);
        $gopay = $accountService->create($user, [
            'name' => 'GoPay',
            'type' => 'e_wallet',
            'currency_code' => 'IDR',
            'opening_balance' => 200000,
        ]);

        $transactionService->createTransfer($user, [
            'account_id' => $bca->id,
            'destination_account_id' => $gopay->id,
            'amount' => 300000,
            'date' => '2026-12-21',
        ]);

        $this->assertSame('700000.0000', $balanceService->balanceForAccount($bca));
        $this->assertSame('500000.0000', $balanceService->balanceForAccount($gopay));
        $this->assertSame(['IDR' => '1200000.0000'], $balanceService->netWorthByCurrency($user));
    }

    public function test_quick_template_execution_creates_independent_transaction(): void
    {
        $user = User::factory()->create();
        $category = Category::factory()->for($user)->create(['type' => 'expense']);
        $template = QuickTemplate::factory()->for($user)->for($category)->withoutAccount()->create([
            'amount' => 32000,
            'currency_code' => 'IDR',
            'name' => 'Morning Coffee',
        ]);

        $tx = app(QuickTemplateService::class)->execute($user, $template, '2026-12-21');
        $template->update(['amount' => 50000]);

        $tx->refresh();
        $this->assertSame('32000.0000', $tx->total_amount);
        $this->assertSame(Transaction::CLASSIFICATION_EXPENSE, $tx->classification);
        $this->assertSame('quick_add', $tx->source);
    }
}
