<?php

namespace App\Models;

use Database\Factories\DebtSettlementFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/**
 * Records how much of a transaction is applied to a specific debt.
 *
 * One transaction may settle several debts, and one debt may be settled by
 * several transactions.
 */
#[Fillable(['transaction_id', 'debt_id', 'amount'])]
class DebtSettlement extends Model
{
    /** @use HasFactory<DebtSettlementFactory> */
    use HasFactory;

    protected function casts(): array
    {
        return [
            'amount' => 'decimal:4',
        ];
    }

    /** Get the transaction that contains this debt payment. */
    public function transaction(): BelongsTo
    {
        return $this->belongsTo(Transaction::class);
    }

    /** Get the debt reduced by this payment. */
    public function debt(): BelongsTo
    {
        return $this->belongsTo(Debt::class);
    }
}
