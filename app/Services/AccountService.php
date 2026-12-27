<?php

namespace App\Services;

use App\Models\Account;
use App\Models\Transaction;
use App\Models\User;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

/**
 * Manages financial accounts and atomic opening-balance creation.
 */
class AccountService
{
    private const SCALE = 4;

    public function __construct(
        private readonly AccountBalanceService $balanceService,
    ) {}

    /**
     * Create an account and optionally record its opening balance transaction atomically.
     *
     * @param  array{name: string, type: string, currency_code?: string, opening_balance?: numeric-string|int|float|null, opening_date?: string|null}  $data
     */
    public function create(User $user, array $data): Account
    {
        return DB::transaction(function () use ($user, $data): Account {
            $currency = strtoupper($data['currency_code'] ?? 'IDR');

            $account = Account::query()->create([
                'user_id' => $user->id,
                'name' => trim($data['name']),
                'type' => $data['type'],
                'currency_code' => $currency,
                'archived_at' => null,
            ]);

            $openingBalance = $this->normalizeDecimal($data['opening_balance'] ?? '0');

            if (bccomp($openingBalance, '0', self::SCALE) > 0) {
                // Record opening balance as a transaction rather than storing a balance column on accounts.
                Transaction::query()->create([
                    'user_id' => $user->id,
                    'account_id' => $account->id,
                    'destination_account_id' => null,
                    'category_id' => null,
                    'person_id' => null,
                    'direction' => Transaction::DIRECTION_INFLOW,
                    'classification' => Transaction::CLASSIFICATION_OPENING_BALANCE,
                    'subtotal_amount' => $openingBalance,
                    'tax_amount' => '0.0000',
                    'service_amount' => '0.0000',
                    'total_amount' => $openingBalance,
                    'currency_code' => $currency,
                    'description' => __('messages.opening_balance_description', ['account' => $account->name]),
                    'date' => $data['opening_date'] ?? now()->toDateString(),
                    'source' => 'opening_balance',
                ]);
            }

            return $account;
        });
    }

    /**
     * Update account metadata while preventing currency changes once transactions exist.
     *
     * @param  array{name: string, type: string, currency_code?: string}  $data
     */
    public function update(Account $account, array $data): Account
    {
        $nextCurrency = strtoupper($data['currency_code'] ?? $account->currency_code);

        if ($nextCurrency !== strtoupper($account->currency_code) && $this->hasTransactions($account)) {
            throw ValidationException::withMessages([
                'currency_code' => [__('messages.account_currency_locked')],
            ]);
        }

        $account->update([
            'name' => trim($data['name']),
            'type' => $data['type'],
            'currency_code' => $nextCurrency,
        ]);

        return $account;
    }

    /**
     * Archive an account only when its derived balance is exactly zero.
     */
    public function archive(Account $account): Account
    {
        $balance = $this->balanceService->balanceForAccount($account);

        if (bccomp($balance, '0', self::SCALE) !== 0) {
            throw ValidationException::withMessages([
                'account' => [__('messages.account_archive_nonzero')],
            ]);
        }

        $account->update([
            'archived_at' => now(),
        ]);

        return $account;
    }

    /**
     * Restore a previously archived account back to active status.
     */
    public function unarchive(Account $account): Account
    {
        $account->update([
            'archived_at' => null,
        ]);

        return $account;
    }

    /**
     * Delete an account that has no linked source or destination transactions.
     */
    public function delete(Account $account): void
    {
        if ($this->hasTransactions($account)) {
            throw ValidationException::withMessages([
                'account' => [__('messages.account_delete_has_transactions')],
            ]);
        }

        $account->delete();
    }

    /**
     * Check whether an account participates in any transaction as source or destination.
     */
    public function hasTransactions(Account $account): bool
    {
        return $account->transactions()->exists() || $account->destinationTransactions()->exists();
    }

    /**
     * Normalize numeric input into a fixed-scale decimal string.
     */
    private function normalizeDecimal(mixed $value): string
    {
        if ($value === null || $value === '') {
            return '0.0000';
        }

        return number_format((float) $value, self::SCALE, '.', '');
    }
}
