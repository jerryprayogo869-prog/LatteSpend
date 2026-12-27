<?php

namespace App\Models;

use Database\Factories\DebtFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;

/**
 * Represents one receivable or payable obligation involving a person.
 *
 * Payment allocations are recorded as settlements. A manual close without
 * payment is recorded as a closure that writes off the remaining amount.
 */
#[Fillable(['user_id', 'person_id', 'source_transaction_id', 'type', 'amount', 'currency_code', 'debt_date', 'status', 'description'])]
class Debt extends Model
{
    public const TYPE_RECEIVABLE = 'receivable';

    public const TYPE_PAYABLE = 'payable';

    public const STATUS_OPEN = 'open';

    public const STATUS_PARTIAL = 'partial';

    public const STATUS_SETTLED = 'settled';

    public const STATUS_CLOSED = 'closed';

    /** @use HasFactory<DebtFactory> */
    use HasFactory;

    protected function casts(): array
    {
        return [
            'amount' => 'decimal:4',
            'debt_date' => 'date',
        ];
    }

    /** Get the user who owns this debt record. */
    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    /** Get the person involved in this debt. */
    public function person(): BelongsTo
    {
        return $this->belongsTo(Person::class);
    }

    /** Get the transaction that originally created this debt, if any. */
    public function sourceTransaction(): BelongsTo
    {
        return $this->belongsTo(Transaction::class, 'source_transaction_id');
    }

    /** Get payments applied to this debt. */
    public function settlements(): HasMany
    {
        return $this->hasMany(DebtSettlement::class);
    }

    /** Get the record for a non-payment closure of this debt, if any. */
    public function closure(): HasOne
    {
        return $this->hasOne(DebtClosure::class);
    }
}
