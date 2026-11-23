<?php

namespace App\Models;

use Database\Factories\TransactionFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

/**
 * Represents a financial movement and the source record for balance
 * calculations.
 *
 * The direction controls how the movement affects account balances, while the
 * classification controls how it is grouped in reports. Tracking-only entries
 * may leave account_id as null so they count toward reports and budgets
 * without affecting any account balance.
 */
#[Fillable(['user_id', 'account_id', 'destination_account_id', 'category_id', 'person_id', 'direction', 'classification', 'subtotal_amount', 'tax_amount', 'service_amount', 'total_amount', 'currency_code', 'description', 'date', 'source'])]
class Transaction extends Model
{
    public const DIRECTION_INFLOW = 'inflow';

    public const DIRECTION_OUTFLOW = 'outflow';

    public const DIRECTION_INTERNAL_TRANSFER = 'internal_transfer';

    public const CLASSIFICATION_INCOME = 'income';

    public const CLASSIFICATION_EXPENSE = 'expense';

    public const CLASSIFICATION_TRANSFER = 'transfer';

    public const CLASSIFICATION_OTHER = 'other';

    public const CLASSIFICATION_OPENING_BALANCE = 'opening_balance';

    /** @use HasFactory<TransactionFactory> */
    use HasFactory;

    protected function casts(): array
    {
        return [
            'subtotal_amount' => 'decimal:4',
            'tax_amount' => 'decimal:4',
            'service_amount' => 'decimal:4',
            'total_amount' => 'decimal:4',
            'date' => 'date',
        ];
    }

    /** Get the user who owns this transaction. */
    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    /** Get the account from which funds leave or into which they arrive, if any. */
    public function account(): BelongsTo
    {
        return $this->belongsTo(Account::class);
    }

    /** Get the destination account for an internal transfer, if any. */
    public function destinationAccount(): BelongsTo
    {
        return $this->belongsTo(Account::class, 'destination_account_id');
    }

    /** Get the category assigned to this transaction, if any. */
    public function category(): BelongsTo
    {
        return $this->belongsTo(Category::class);
    }

    /** Get the person associated with this transaction, if any. */
    public function person(): BelongsTo
    {
        return $this->belongsTo(Person::class);
    }

    /** Get the receipt or split-bill items recorded for this transaction. */
    public function items(): HasMany
    {
        return $this->hasMany(TransactionItem::class);
    }

    /** Get debt records created from this transaction. */
    public function sourcedDebts(): HasMany
    {
        return $this->hasMany(Debt::class, 'source_transaction_id');
    }

    /** Get debt payments applied from this transaction. */
    public function debtSettlements(): HasMany
    {
        return $this->hasMany(DebtSettlement::class);
    }
}
