<?php

namespace App\Services;

use App\Models\Account;
use App\Models\Category;
use App\Models\Person;
use App\Models\Transaction;
use App\Models\TransactionItemAllocation;
use App\Models\User;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

/**
 * Handles creation, updates, transfers, itemized receipts, and safe deletion of transactions.
 *
 * Enforces ownership, active account status, currency synchronization, arithmetic integrity
 * (subtotal + tax + service = total), and dependency guards for splits and debt settlements.
 */
class TransactionService
{
    private const SCALE = 4;

    /**
     * Create an income, expense (optionally accountless or itemized), or internal transfer transaction.
     *
     * @param  array<string, mixed>  $data
     */
    public function create(User $user, array $data): Transaction
    {
        return DB::transaction(function () use ($user, $data): Transaction {
            $classification = (string) $data['classification'];

            if ($classification === Transaction::CLASSIFICATION_TRANSFER) {
                return $this->createTransfer($user, $data);
            }

            if (! in_array($classification, [Transaction::CLASSIFICATION_INCOME, Transaction::CLASSIFICATION_EXPENSE], true)) {
                throw ValidationException::withMessages([
                    'classification' => [__('messages.transaction_invalid_classification')],
                ]);
            }

            $direction = $classification === Transaction::CLASSIFICATION_INCOME
                ? Transaction::DIRECTION_INFLOW
                : Transaction::DIRECTION_OUTFLOW;

            $account = $this->resolveActiveAccount($user, $data['account_id'] ?? null, 'account_id');
            $currencyCode = $this->resolveCurrencyCode($account, $data['currency_code'] ?? null);
            $category = $this->resolveCategory($user, $data['category_id'] ?? null, $classification, 'category_id');
            $person = $this->resolvePerson($user, $data['person_id'] ?? null);

            $rawItems = is_array($data['items'] ?? null) ? $data['items'] : [];
            $taxAmount = $this->normalizeDecimal($data['tax_amount'] ?? '0');
            $serviceAmount = $this->normalizeDecimal($data['service_amount'] ?? '0');

            $normalizedItems = $this->normalizeAndValidateItems($user, $rawItems, $classification);

            if ($normalizedItems !== []) {
                $subtotalAmount = $this->sumItemSubtotals($normalizedItems);
                $totalAmount = bcadd(bcadd($subtotalAmount, $taxAmount, self::SCALE), $serviceAmount, self::SCALE);

                if (isset($data['total_amount']) && $data['total_amount'] !== '') {
                    $providedTotal = $this->normalizeDecimal($data['total_amount']);

                    if (bccomp($providedTotal, $totalAmount, self::SCALE) !== 0) {
                        throw ValidationException::withMessages([
                            'total_amount' => [__('messages.transaction_total_mismatch')],
                        ]);
                    }
                }
            } else {
                $subtotalAmount = $this->normalizeDecimal($data['subtotal_amount'] ?? $data['total_amount'] ?? '0');
                $totalAmount = isset($data['total_amount']) && $data['total_amount'] !== ''
                    ? $this->normalizeDecimal($data['total_amount'])
                    : bcadd(bcadd($subtotalAmount, $taxAmount, self::SCALE), $serviceAmount, self::SCALE);

                $expectedTotal = bcadd(bcadd($subtotalAmount, $taxAmount, self::SCALE), $serviceAmount, self::SCALE);

                if (bccomp($expectedTotal, $totalAmount, self::SCALE) !== 0) {
                    throw ValidationException::withMessages([
                        'total_amount' => [__('messages.transaction_total_mismatch')],
                    ]);
                }
            }

            if (bccomp($totalAmount, '0', self::SCALE) <= 0) {
                throw ValidationException::withMessages([
                    'total_amount' => [__('messages.amount_must_be_positive')],
                ]);
            }

            $transaction = Transaction::query()->create([
                'user_id' => $user->id,
                'account_id' => $account?->id,
                'destination_account_id' => null,
                'category_id' => $category?->id,
                'person_id' => $person?->id,
                'direction' => $direction,
                'classification' => $classification,
                'subtotal_amount' => $subtotalAmount,
                'tax_amount' => $taxAmount,
                'service_amount' => $serviceAmount,
                'total_amount' => $totalAmount,
                'currency_code' => $currencyCode,
                'description' => isset($data['description']) ? trim((string) $data['description']) : null,
                'date' => (string) $data['date'],
                'source' => (string) ($data['source'] ?? 'manual'),
            ]);

            foreach ($normalizedItems as $item) {
                $transaction->items()->create($item);
            }

            return $transaction->load(['account', 'destinationAccount', 'category', 'person', 'items.category']);
        });
    }

    /**
     * Create a single internal transfer transaction between two distinct active owned accounts.
     *
     * @param  array<string, mixed>  $data
     */
    public function createTransfer(User $user, array $data): Transaction
    {
        return DB::transaction(function () use ($user, $data): Transaction {
            $sourceAccount = $this->resolveActiveAccount($user, $data['account_id'] ?? null, 'account_id', required: true);
            $destinationAccount = $this->resolveActiveAccount($user, $data['destination_account_id'] ?? null, 'destination_account_id', required: true);

            if ($sourceAccount->id === $destinationAccount->id) {
                throw ValidationException::withMessages([
                    'destination_account_id' => [__('messages.transfer_same_account')],
                ]);
            }

            if (strtoupper($sourceAccount->currency_code) !== strtoupper($destinationAccount->currency_code)) {
                throw ValidationException::withMessages([
                    'destination_account_id' => [__('messages.transfer_currency_mismatch')],
                ]);
            }

            $amount = $this->normalizeDecimal($data['amount'] ?? $data['total_amount'] ?? '0');

            if (bccomp($amount, '0', self::SCALE) <= 0) {
                throw ValidationException::withMessages([
                    'amount' => [__('messages.amount_must_be_positive')],
                ]);
            }

            return Transaction::query()->create([
                'user_id' => $user->id,
                'account_id' => $sourceAccount->id,
                'destination_account_id' => $destinationAccount->id,
                'category_id' => null,
                'person_id' => null,
                'direction' => Transaction::DIRECTION_INTERNAL_TRANSFER,
                'classification' => Transaction::CLASSIFICATION_TRANSFER,
                'subtotal_amount' => $amount,
                'tax_amount' => '0.0000',
                'service_amount' => '0.0000',
                'total_amount' => $amount,
                'currency_code' => strtoupper($sourceAccount->currency_code),
                'description' => isset($data['description']) ? trim((string) $data['description']) : null,
                'date' => (string) $data['date'],
                'source' => (string) ($data['source'] ?? 'transfer'),
            ])->load(['account', 'destinationAccount']);
        });
    }

    /**
     * Update an existing transaction if it has no linked split-bill, debt, or settlement dependencies.
     *
     * @param  array<string, mixed>  $data
     */
    public function update(User $user, Transaction $transaction, array $data): Transaction
    {
        if ($this->hasFinancialDependencies($transaction) || in_array($transaction->classification, [Transaction::CLASSIFICATION_OPENING_BALANCE, Transaction::CLASSIFICATION_OTHER], true)) {
            throw ValidationException::withMessages([
                'transaction' => [__('messages.transaction_protected_update')],
            ]);
        }

        return DB::transaction(function () use ($user, $transaction, $data): Transaction {
            if ($transaction->classification === Transaction::CLASSIFICATION_TRANSFER) {
                $sourceAccount = $this->resolveActiveAccount($user, $data['account_id'] ?? null, 'account_id', required: true);
                $destinationAccount = $this->resolveActiveAccount($user, $data['destination_account_id'] ?? null, 'destination_account_id', required: true);

                if ($sourceAccount->id === $destinationAccount->id) {
                    throw ValidationException::withMessages([
                        'destination_account_id' => [__('messages.transfer_same_account')],
                    ]);
                }

                if (strtoupper($sourceAccount->currency_code) !== strtoupper($destinationAccount->currency_code)) {
                    throw ValidationException::withMessages([
                        'destination_account_id' => [__('messages.transfer_currency_mismatch')],
                    ]);
                }

                $amount = $this->normalizeDecimal($data['total_amount'] ?? $data['amount'] ?? '0');

                if (bccomp($amount, '0', self::SCALE) <= 0) {
                    throw ValidationException::withMessages([
                        'total_amount' => [__('messages.amount_must_be_positive')],
                    ]);
                }

                $transaction->update([
                    'account_id' => $sourceAccount->id,
                    'destination_account_id' => $destinationAccount->id,
                    'subtotal_amount' => $amount,
                    'tax_amount' => '0.0000',
                    'service_amount' => '0.0000',
                    'total_amount' => $amount,
                    'currency_code' => strtoupper($sourceAccount->currency_code),
                    'description' => isset($data['description']) ? trim((string) $data['description']) : null,
                    'date' => (string) $data['date'],
                ]);

                return $transaction->refresh();
            }

            $classification = $transaction->classification;
            $account = $this->resolveActiveAccount($user, $data['account_id'] ?? null, 'account_id');
            $currencyCode = $this->resolveCurrencyCode($account, $data['currency_code'] ?? $transaction->currency_code);
            $category = $this->resolveCategory($user, $data['category_id'] ?? null, $classification, 'category_id');
            $person = $this->resolvePerson($user, $data['person_id'] ?? null);

            $taxAmount = $this->normalizeDecimal($data['tax_amount'] ?? '0');
            $serviceAmount = $this->normalizeDecimal($data['service_amount'] ?? '0');
            $hasItemsKey = array_key_exists('items', $data) && is_array($data['items']);
            $normalizedItems = $hasItemsKey
                ? $this->normalizeAndValidateItems($user, $data['items'], $classification)
                : [];

            if ($hasItemsKey && $normalizedItems !== []) {
                $subtotalAmount = $this->sumItemSubtotals($normalizedItems);
                $totalAmount = bcadd(bcadd($subtotalAmount, $taxAmount, self::SCALE), $serviceAmount, self::SCALE);
            } else {
                $subtotalAmount = $this->normalizeDecimal($data['subtotal_amount'] ?? $data['total_amount'] ?? '0');
                $totalAmount = isset($data['total_amount']) && $data['total_amount'] !== ''
                    ? $this->normalizeDecimal($data['total_amount'])
                    : bcadd(bcadd($subtotalAmount, $taxAmount, self::SCALE), $serviceAmount, self::SCALE);

                $expectedTotal = bcadd(bcadd($subtotalAmount, $taxAmount, self::SCALE), $serviceAmount, self::SCALE);

                if (bccomp($expectedTotal, $totalAmount, self::SCALE) !== 0) {
                    throw ValidationException::withMessages([
                        'total_amount' => [__('messages.transaction_total_mismatch')],
                    ]);
                }
            }

            if (bccomp($totalAmount, '0', self::SCALE) <= 0) {
                throw ValidationException::withMessages([
                    'total_amount' => [__('messages.amount_must_be_positive')],
                ]);
            }

            $transaction->update([
                'account_id' => $account?->id,
                'category_id' => $category?->id,
                'person_id' => $person?->id,
                'subtotal_amount' => $subtotalAmount,
                'tax_amount' => $taxAmount,
                'service_amount' => $serviceAmount,
                'total_amount' => $totalAmount,
                'currency_code' => $currencyCode,
                'description' => isset($data['description']) ? trim((string) $data['description']) : null,
                'date' => (string) $data['date'],
            ]);

            if ($hasItemsKey) {
                $transaction->items()->delete();

                foreach ($normalizedItems as $item) {
                    $transaction->items()->create($item);
                }
            }

            return $transaction->refresh();
        });
    }

    /**
     * Delete a transaction when no split allocations, debts, or settlements depend on it.
     */
    public function delete(Transaction $transaction): void
    {
        if ($this->hasFinancialDependencies($transaction)) {
            throw ValidationException::withMessages([
                'transaction' => [__('messages.transaction_protected_delete')],
            ]);
        }

        $transaction->delete();
    }

    /**
     * Determine whether a transaction is linked to split allocations, debts, or debt settlements.
     */
    public function hasFinancialDependencies(Transaction $transaction): bool
    {
        if ($transaction->sourcedDebts()->exists() || $transaction->debtSettlements()->exists()) {
            return true;
        }

        return TransactionItemAllocation::query()
            ->whereHas('transactionItem', fn ($query) => $query->where('transaction_id', $transaction->id))
            ->exists();
    }

    /**
     * Resolve an active account owned by the user, or null when optional and omitted.
     */
    private function resolveActiveAccount(User $user, mixed $accountId, string $field, bool $required = false): ?Account
    {
        if ($accountId === null || $accountId === '') {
            if ($required) {
                throw ValidationException::withMessages([
                    $field => [__('messages.account_required')],
                ]);
            }

            return null;
        }

        $account = Account::query()
            ->where('user_id', $user->id)
            ->find($accountId);

        if (! $account) {
            throw ValidationException::withMessages([
                $field => [__('messages.invalid_account')],
            ]);
        }

        if ($account->archived_at !== null) {
            throw ValidationException::withMessages([
                $field => [__('messages.account_is_archived')],
            ]);
        }

        return $account;
    }

    /**
     * Synchronize currency_code with the selected account or default to IDR for accountless tracking.
     */
    private function resolveCurrencyCode(?Account $account, mixed $providedCurrency): string
    {
        if ($account !== null) {
            $accountCurrency = strtoupper($account->currency_code);

            if ($providedCurrency !== null && $providedCurrency !== '' && strtoupper((string) $providedCurrency) !== $accountCurrency) {
                throw ValidationException::withMessages([
                    'currency_code' => [__('messages.transaction_currency_mismatch')],
                ]);
            }

            return $accountCurrency;
        }

        $currency = strtoupper((string) ($providedCurrency ?: 'IDR'));

        return strlen($currency) === 3 ? $currency : 'IDR';
    }

    /**
     * Resolve a category owned by the user whose type matches the transaction classification.
     */
    private function resolveCategory(User $user, mixed $categoryId, string $expectedType, string $field): ?Category
    {
        if ($categoryId === null || $categoryId === '') {
            return null;
        }

        $category = Category::query()
            ->where('user_id', $user->id)
            ->find($categoryId);

        if (! $category) {
            throw ValidationException::withMessages([
                $field => [__('messages.invalid_category')],
            ]);
        }

        if ($category->type !== $expectedType) {
            throw ValidationException::withMessages([
                $field => [__('messages.category_type_mismatch')],
            ]);
        }

        return $category;
    }

    /**
     * Resolve an optional contact owned by the user.
     */
    private function resolvePerson(User $user, mixed $personId): ?Person
    {
        if ($personId === null || $personId === '') {
            return null;
        }

        $person = Person::query()
            ->where('user_id', $user->id)
            ->find($personId);

        if (! $person) {
            throw ValidationException::withMessages([
                'person_id' => [__('messages.invalid_person')],
            ]);
        }

        return $person;
    }

    /**
     * Validate and normalize receipt line items against the transaction classification.
     *
     * @param  array<int, array<string, mixed>>  $rawItems
     * @return array<int, array{category_id: int|null, item_name: string, quantity: int, price: string, subtotal: string}>
     */
    private function normalizeAndValidateItems(User $user, array $rawItems, string $expectedCategoryType): array
    {
        $normalized = [];

        foreach ($rawItems as $index => $item) {
            $category = $this->resolveCategory(
                $user,
                $item['category_id'] ?? null,
                $expectedCategoryType,
                "items.{$index}.category_id",
            );

            $quantity = max(1, (int) ($item['quantity'] ?? 1));
            $price = $this->normalizeDecimal($item['price'] ?? '0');
            $computedSubtotal = bcmul($price, (string) $quantity, self::SCALE);

            if (bccomp($computedSubtotal, '0', self::SCALE) <= 0) {
                throw ValidationException::withMessages([
                    "items.{$index}.price" => [__('messages.amount_must_be_positive')],
                ]);
            }

            if (isset($item['subtotal']) && $item['subtotal'] !== '') {
                $providedSubtotal = $this->normalizeDecimal($item['subtotal']);

                if (bccomp($providedSubtotal, $computedSubtotal, self::SCALE) !== 0) {
                    throw ValidationException::withMessages([
                        "items.{$index}.subtotal" => [__('messages.item_subtotal_mismatch')],
                    ]);
                }
            }

            $normalized[] = [
                'category_id' => $category?->id,
                'item_name' => trim((string) $item['item_name']),
                'quantity' => $quantity,
                'price' => $price,
                'subtotal' => $computedSubtotal,
            ];
        }

        return $normalized;
    }

    /**
     * Sum normalized item subtotals using fixed-scale bcmath arithmetic.
     *
     * @param  array<int, array{subtotal: string}>  $items
     */
    private function sumItemSubtotals(array $items): string
    {
        $sum = '0.0000';

        foreach ($items as $item) {
            $sum = bcadd($sum, $item['subtotal'], self::SCALE);
        }

        return $sum;
    }

    /**
     * Normalize numeric input into a scale-4 decimal string.
     */
    private function normalizeDecimal(mixed $value): string
    {
        if ($value === null || $value === '') {
            return '0.0000';
        }

        return number_format((float) $value, self::SCALE, '.', '');
    }
}
