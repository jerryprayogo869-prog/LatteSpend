<?php

namespace App\Services;

use App\Models\Debt;
use App\Models\Person;
use App\Models\Transaction;
use App\Models\TransactionItem;
use App\Models\TransactionItemAllocation;
use App\Models\User;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;
use InvalidArgumentException;

/**
 * Coordinates atomic split-bill persistence across transactions, items, allocations, and debts (SF-09).
 */
class SplitBillService
{
    private const SCALE = 4;

    public function __construct(
        private readonly TransactionService $transactionService,
        private readonly SplitBillCalculator $calculator,
    ) {}

    /**
     * Create a new itemized expense transaction along with item allocations and friend receivables atomically.
     *
     * @param  array<string, mixed>  $data
     */
    public function createSplitTransaction(User $user, array $data): Transaction
    {
        return DB::transaction(function () use ($user, $data): Transaction {
            $rawItems = is_array($data['items'] ?? null) ? $data['items'] : [];
            $this->assertPeopleOwned($user, $rawItems);

            $data['classification'] = Transaction::CLASSIFICATION_EXPENSE;
            $data['source'] = (string) ($data['source'] ?? 'ocr_split');

            $transaction = $this->transactionService->create($user, $data);
            $transaction->load('items');

            $calculatorItems = $this->persistAllocations(
                $transaction->items->values()->all(),
                $rawItems,
            );

            $this->createReceivableDebts($user, $transaction, $calculatorItems);

            return $transaction->load(['account', 'category', 'items.category', 'items.allocations.person', 'sourcedDebts.person']);
        });
    }

    /**
     * Attach split-bill allocations and receivables to an existing unsplit expense transaction.
     *
     * @param  array<int, array{transaction_item_id: int, allocations: array<int, array{person_id: int, allocated_amount: numeric-string|int|float}>}>  $itemAllocations
     */
    public function splitExistingTransaction(User $user, Transaction $transaction, array $itemAllocations): Transaction
    {
        if ($transaction->classification !== Transaction::CLASSIFICATION_EXPENSE) {
            throw ValidationException::withMessages([
                'transaction' => [__('messages.split_expense_only')],
            ]);
        }

        if ($this->transactionService->hasFinancialDependencies($transaction)) {
            throw ValidationException::withMessages([
                'transaction' => [__('messages.split_already_exists')],
            ]);
        }

        return DB::transaction(function () use ($user, $transaction, $itemAllocations): Transaction {
            $transaction->load('items');

            if ($transaction->items->isEmpty()) {
                throw ValidationException::withMessages([
                    'transaction' => [__('messages.split_requires_items')],
                ]);
            }

            $allocationMap = [];

            foreach ($itemAllocations as $entry) {
                $allocationMap[(int) $entry['transaction_item_id']] = $entry['allocations'] ?? [];
            }

            $this->assertPeopleOwned($user, $itemAllocations);

            $rawItems = [];
            $orderedItems = $transaction->items->values()->all();

            foreach ($orderedItems as $item) {
                $rawItems[] = [
                    'allocations' => $allocationMap[$item->id] ?? [],
                ];
            }

            $calculatorItems = $this->persistAllocations($orderedItems, $rawItems);
            $this->createReceivableDebts($user, $transaction, $calculatorItems);

            return $transaction->load(['items.allocations.person', 'sourcedDebts.person']);
        });
    }

    /**
     * Verify that every referenced person_id belongs to the authenticated user.
     *
     * @param  array<int, array<string, mixed>>  $items
     */
    private function assertPeopleOwned(User $user, array $items): void
    {
        $personIds = [];

        foreach ($items as $item) {
            foreach (($item['allocations'] ?? []) as $allocation) {
                if (isset($allocation['person_id'])) {
                    $personIds[] = (int) $allocation['person_id'];
                }
            }
        }

        $uniqueIds = array_values(array_unique($personIds));

        if ($uniqueIds === []) {
            return;
        }

        $ownedCount = Person::query()
            ->where('user_id', $user->id)
            ->whereIn('id', $uniqueIds)
            ->count();

        if ($ownedCount !== count($uniqueIds)) {
            throw ValidationException::withMessages([
                'items' => [__('messages.invalid_person')],
            ]);
        }
    }

    /**
     * Persist allocation rows for each transaction item and build the calculator input structure.
     *
     * @param  array<int, TransactionItem>  $persistedItems
     * @param  array<int, array<string, mixed>>  $rawItems
     * @return array<int, array{subtotal: string, allocations: array<int, array{person_id: int, allocated_amount: string}>}>
     */
    private function persistAllocations(array $persistedItems, array $rawItems): array
    {
        $calculatorItems = [];

        foreach ($persistedItems as $index => $item) {
            $rawAllocations = $rawItems[$index]['allocations'] ?? [];
            $mergedByPerson = [];

            foreach ($rawAllocations as $allocation) {
                $amount = number_format((float) ($allocation['allocated_amount'] ?? 0), self::SCALE, '.', '');

                if (bccomp($amount, '0', self::SCALE) <= 0) {
                    continue;
                }

                $personId = (int) $allocation['person_id'];
                $mergedByPerson[$personId] = bcadd($mergedByPerson[$personId] ?? '0.0000', $amount, self::SCALE);
            }

            $normalizedAllocations = [];

            foreach ($mergedByPerson as $personId => $allocatedAmount) {
                TransactionItemAllocation::query()->create([
                    'transaction_item_id' => $item->id,
                    'person_id' => $personId,
                    'allocated_amount' => $allocatedAmount,
                ]);

                $normalizedAllocations[] = [
                    'person_id' => $personId,
                    'allocated_amount' => $allocatedAmount,
                ];
            }

            $calculatorItems[] = [
                'subtotal' => (string) $item->subtotal,
                'allocations' => $normalizedAllocations,
            ];
        }

        return $calculatorItems;
    }

    /**
     * Run proportional tax/service math and create one receivable debt per participating friend.
     *
     * @param  array<int, array{subtotal: string, allocations: array<int, array{person_id: int, allocated_amount: string}>}>  $calculatorItems
     */
    private function createReceivableDebts(User $user, Transaction $transaction, array $calculatorItems): void
    {
        try {
            $breakdown = $this->calculator->calculate(
                $calculatorItems,
                (string) $transaction->tax_amount,
                (string) $transaction->service_amount,
                (string) $transaction->total_amount,
            );
        } catch (InvalidArgumentException $exception) {
            throw ValidationException::withMessages([
                'items' => [$exception->getMessage()],
            ]);
        }

        if ($breakdown['people'] === []) {
            throw ValidationException::withMessages([
                'items' => [__('messages.split_requires_allocation')],
            ]);
        }

        $description = $transaction->description
            ? __('messages.split_bill_debt_description', ['description' => $transaction->description])
            : __('messages.split_bill_debt_default');

        foreach ($breakdown['people'] as $personId => $share) {
            Debt::query()->create([
                'user_id' => $user->id,
                'person_id' => $personId,
                'source_transaction_id' => $transaction->id,
                'type' => Debt::TYPE_RECEIVABLE,
                'amount' => $share['total'],
                'currency_code' => $transaction->currency_code,
                'debt_date' => $transaction->date->toDateString(),
                'status' => Debt::STATUS_OPEN,
                'description' => $description,
            ]);
        }
    }
}
