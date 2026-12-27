<?php

namespace Tests\Feature;

use App\Models\Category;
use App\Models\Transaction;
use App\Models\User;
use App\Services\AccountService;
use App\Services\BudgetEvaluator;
use App\Services\BudgetService;
use App\Services\ReportingService;
use App\Services\TransactionService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class BudgetsAndReportsTest extends TestCase
{
    use RefreshDatabase;

    public function test_reports_exclude_opening_balance_transfer_and_other_settlements(): void
    {
        $user = User::factory()->create();
        $accountService = app(AccountService::class);
        $transactionService = app(TransactionService::class);
        $reportingService = app(ReportingService::class);

        $bca = $accountService->create($user, [
            'name' => 'BCA',
            'type' => 'bank',
            'currency_code' => 'IDR',
            'opening_balance' => 5000000,
            'opening_date' => '2026-12-01',
        ]);
        $cash = $accountService->create($user, [
            'name' => 'Cash',
            'type' => 'cash',
            'currency_code' => 'IDR',
            'opening_balance' => 0,
        ]);

        $incomeCat = Category::factory()->for($user)->create(['type' => 'income']);
        $expenseCat = Category::factory()->for($user)->create(['type' => 'expense']);

        $transactionService->create($user, [
            'classification' => Transaction::CLASSIFICATION_INCOME,
            'account_id' => $bca->id,
            'category_id' => $incomeCat->id,
            'total_amount' => 1000000,
            'date' => '2026-12-05',
        ]);
        $transactionService->create($user, [
            'classification' => Transaction::CLASSIFICATION_EXPENSE,
            'account_id' => $bca->id,
            'category_id' => $expenseCat->id,
            'total_amount' => 850000,
            'date' => '2026-12-06',
        ]);
        $transactionService->createTransfer($user, [
            'account_id' => $bca->id,
            'destination_account_id' => $cash->id,
            'amount' => 200000,
            'date' => '2026-12-07',
        ]);
        Transaction::factory()->for($user)->for($bca)->create([
            'category_id' => null,
            'direction' => Transaction::DIRECTION_INFLOW,
            'classification' => Transaction::CLASSIFICATION_OTHER,
            'subtotal_amount' => 300000,
            'total_amount' => 300000,
            'date' => '2026-12-08',
        ]);

        $summary = $reportingService->monthlySummary($user, 12, 2026, 'IDR');
        $this->assertSame('1000000.0000', $summary['income']);
        $this->assertSame('850000.0000', $summary['expense']);

        $budgetService = app(BudgetService::class);
        $budgetService->create($user, [
            'category_id' => $expenseCat->id,
            'amount' => 1000000,
            'currency_code' => 'IDR',
            'month' => 12,
            'year' => 2026,
        ]);

        $evaluated = $budgetService->listEvaluated($user, 12, 2026, 'IDR');
        $this->assertSame(BudgetEvaluator::STATUS_WARNING, $evaluated[0]['status']);
    }
}
