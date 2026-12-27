<?php

namespace App\Services;

use App\Models\Account;
use App\Models\Debt;
use App\Models\DebtClosure;
use App\Models\DebtSettlement;
use App\Models\Person;
use App\Models\Transaction;
use App\Models\User;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

/**
 * Manages manual debts/receivables, atomic settlements, and write-off closures (SF-10).
 *
 * Settlements always record transactions with classification = 'other' so account
 * balances stay accurate without double-counting income or expense reports.
 */
class DebtService
{
    private const SCALE = 4;

    /**
     * Create a manual receivable or payable obligation.
     *
     * @param  array<string, mixed>  $data
     */
    public function create(User $user, array $data): Debt
    {
        $person = Person::query()
            ->where('user_id', $user->id)
            ->find($data['person_id']);

        if (! $person) {
            throw ValidationException::withMessages([
                'person_id' => [__('messages.invalid_person')],
            ]);
        }

        $amount = number_format((float) $data['amount'], self::SCALE, '.', '');

        if (bccomp($amount, '0', self::SCALE) <= 0) {
            throw ValidationException::withMessages([
                'amount' => [__('messages.amount_must_be_positive')],
            ]);
        }

        return Debt::query()->create([
            'user_id' => $user->id,
            'person_id' => $person->id,
            'source_transaction_id' => null,
            'type' => (string) $data['type'],
            'amount' => $amount,
            'currency_code' => strtoupper((string) ($data['currency_code'] ?? 'IDR')),
            'debt_date' => (string) $data['debt_date'],
            'status' => Debt::STATUS_OPEN,
            'description' => isset($data['description']) ? trim((string) $data['description']) : null,
        ]);
    }

    /**
     * Calculate the remaining unpaid balance of a debt after settlements and write-offs.
     */
    public function remainingAmount(Debt $debt): string
    {
        $settled = $debt->relationLoaded('settlements')
            ? (string) $debt->settlements->sum('amount')
            : (string) $debt->settlements()->sum('amount');

        $writtenOff = $debt->relationLoaded('closure')
            ? (string) ($debt->closure?->amount_written_off ?? '0')
            : (string) ($debt->closure()->value('amount_written_off') ?? '0');

        $totalReduced = bcadd(
            number_format((float) $settled, self::SCALE, '.', ''),
            number_format((float) $writtenOff, self::SCALE, '.', ''),
            self::SCALE,
        );

        $remaining = bcsub((string) $debt->amount, $totalReduced, self::SCALE);

        return bccomp($remaining, '0', self::SCALE) < 0 ? '0.0000' : $remaining;
    }

    /**
     * Record a partial or full payment settlement atomically with a classification='other' transaction.
     *
     * @param  array<string, mixed>  $data
     */
    public function settle(User $user, Debt $debt, array $data): DebtSettlement
    {
        return DB::transaction(function () use ($user, $debt, $data): DebtSettlement {
            /** @var Debt $lockedDebt */
            $lockedDebt = Debt::query()
                ->with(['settlements', 'closure'])
                ->lockForUpdate()
                ->findOrFail($debt->id);

            if (! in_array($lockedDebt->status, [Debt::STATUS_OPEN, Debt::STATUS_PARTIAL], true)) {
                throw ValidationException::withMessages([
                    'debt' => [__('messages.debt_already_resolved')],
                ]);
            }

            $remaining = $this->remainingAmount($lockedDebt);
            $amount = number_format((float) $data['amount'], self::SCALE, '.', '');

            if (bccomp($amount, '0', self::SCALE) <= 0) {
                throw ValidationException::withMessages([
                    'amount' => [__('messages.amount_must_be_positive')],
                ]);
            }

            if (bccomp($amount, $remaining, self::SCALE) > 0) {
                throw ValidationException::withMessages([
                    'amount' => [__('messages.settlement_exceeds_remaining')],
                ]);
            }

            $account = null;

            if (! empty($data['account_id'])) {
                $account = Account::query()
                    ->where('user_id', $user->id)
                    ->find($data['account_id']);

                if (! $account || $account->archived_at !== null) {
                    throw ValidationException::withMessages([
                        'account_id' => [__('messages.invalid_account')],
                    ]);
                }

                if (strtoupper($account->currency_code) !== strtoupper($lockedDebt->currency_code)) {
                    throw ValidationException::withMessages([
                        'account_id' => [__('messages.transaction_currency_mismatch')],
                    ]);
                }
            }

            // Receiving payment on a receivable increases balance; paying a payable decreases balance.
            $direction = $lockedDebt->type === Debt::TYPE_RECEIVABLE
                ? Transaction::DIRECTION_INFLOW
                : Transaction::DIRECTION_OUTFLOW;

            $transaction = Transaction::query()->create([
                'user_id' => $user->id,
                'account_id' => $account?->id,
                'destination_account_id' => null,
                'category_id' => null,
                'person_id' => $lockedDebt->person_id,
                'direction' => $direction,
                'classification' => Transaction::CLASSIFICATION_OTHER,
                'subtotal_amount' => $amount,
                'tax_amount' => '0.0000',
                'service_amount' => '0.0000',
                'total_amount' => $amount,
                'currency_code' => $lockedDebt->currency_code,
                'description' => isset($data['description']) && trim((string) $data['description']) !== ''
                    ? trim((string) $data['description'])
                    : __('messages.debt_settlement_description'),
                'date' => (string) ($data['date'] ?? now()->toDateString()),
                'source' => 'debt_settlement',
            ]);

            $settlement = DebtSettlement::query()->create([
                'transaction_id' => $transaction->id,
                'debt_id' => $lockedDebt->id,
                'amount' => $amount,
            ]);

            $nextRemaining = bcsub($remaining, $amount, self::SCALE);
            $nextStatus = bccomp($nextRemaining, '0', self::SCALE) === 0
                ? Debt::STATUS_SETTLED
                : Debt::STATUS_PARTIAL;

            $lockedDebt->update([
                'status' => $nextStatus,
            ]);

            return $settlement;
        });
    }

    /**
     * Close a debt without further payment by writing off the remaining balance.
     */
    public function close(Debt $debt, ?string $reason = null): DebtClosure
    {
        return DB::transaction(function () use ($debt, $reason): DebtClosure {
            /** @var Debt $lockedDebt */
            $lockedDebt = Debt::query()
                ->with(['settlements', 'closure'])
                ->lockForUpdate()
                ->findOrFail($debt->id);

            if (! in_array($lockedDebt->status, [Debt::STATUS_OPEN, Debt::STATUS_PARTIAL], true)) {
                throw ValidationException::withMessages([
                    'debt' => [__('messages.debt_already_resolved')],
                ]);
            }

            $remaining = $this->remainingAmount($lockedDebt);

            $closure = DebtClosure::query()->create([
                'debt_id' => $lockedDebt->id,
                'amount_written_off' => $remaining,
                'reason' => $reason !== null && trim($reason) !== '' ? trim($reason) : null,
                'closed_at' => now(),
            ]);

            $lockedDebt->update([
                'status' => Debt::STATUS_CLOSED,
            ]);

            return $closure;
        });
    }

    /**
     * Delete a manual debt only when it has no settlements, closure, or split-bill source transaction.
     */
    public function delete(Debt $debt): void
    {
        if ($debt->source_transaction_id !== null || $debt->settlements()->exists() || $debt->closure()->exists()) {
            throw ValidationException::withMessages([
                'debt' => [__('messages.debt_delete_protected')],
            ]);
        }

        $debt->delete();
    }
}
