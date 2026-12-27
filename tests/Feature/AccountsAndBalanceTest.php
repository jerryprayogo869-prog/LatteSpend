<?php

namespace Tests\Feature;

use App\Models\Account;
use App\Models\Transaction;
use App\Models\User;
use App\Services\AccountBalanceService;
use App\Services\AccountService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Validation\ValidationException;
use Tests\TestCase;

class AccountsAndBalanceTest extends TestCase
{
    use RefreshDatabase;

    public function test_creating_account_with_opening_balance_records_opening_transaction(): void
    {
        $user = User::factory()->create();
        $accountService = app(AccountService::class);
        $balanceService = app(AccountBalanceService::class);

        $account = $accountService->create($user, [
            'name' => 'myBCA',
            'type' => 'bank',
            'currency_code' => 'IDR',
            'opening_balance' => 1500000,
        ]);

        $this->assertDatabaseHas('transactions', [
            'user_id' => $user->id,
            'account_id' => $account->id,
            'direction' => Transaction::DIRECTION_INFLOW,
            'classification' => Transaction::CLASSIFICATION_OPENING_BALANCE,
            'total_amount' => '1500000.0000',
        ]);

        $this->assertSame('1500000.0000', $balanceService->balanceForAccount($account));
    }

    public function test_cannot_archive_account_with_nonzero_balance(): void
    {
        $user = User::factory()->create();
        $accountService = app(AccountService::class);

        $account = $accountService->create($user, [
            'name' => 'GoPay',
            'type' => 'e_wallet',
            'currency_code' => 'IDR',
            'opening_balance' => 50000,
        ]);

        $this->expectException(ValidationException::class);
        $accountService->archive($account);
    }

    public function test_user_cannot_update_another_users_account(): void
    {
        $owner = User::factory()->create();
        $other = User::factory()->create();
        $account = Account::factory()->for($owner)->create();

        $this->actingAs($other)
            ->put("/accounts/{$account->id}", [
                'name' => 'Tampered',
                'type' => 'cash',
                'currency_code' => 'IDR',
            ])
            ->assertForbidden();
    }
}
