<?php

namespace App\Models;

use Database\Factories\TransactionItemAllocationFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/**
 * Assigns part of a transaction item to a person for split-bill accounting.
 *
 * The item-to-person relationship is many-to-many through allocation rows;
 * the account owner's share is the unallocated remainder.
 */
#[Fillable(['transaction_item_id', 'person_id', 'allocated_amount'])]
class TransactionItemAllocation extends Model
{
    /** @use HasFactory<TransactionItemAllocationFactory> */
    use HasFactory;

    protected function casts(): array
    {
        return [
            'allocated_amount' => 'decimal:4',
        ];
    }

    /** Get the transaction item from which this share is allocated. */
    public function transactionItem(): BelongsTo
    {
        return $this->belongsTo(TransactionItem::class);
    }

    /** Get the person assigned this share. */
    public function person(): BelongsTo
    {
        return $this->belongsTo(Person::class);
    }
}
