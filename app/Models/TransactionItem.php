<?php

namespace App\Models;

use Database\Factories\TransactionItemFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

/**
 * Represents one line item on a financial transaction, such as an item read
 * from a receipt.
 */
#[Fillable(['transaction_id', 'category_id', 'item_name', 'quantity', 'price', 'subtotal'])]
class TransactionItem extends Model
{
    /** @use HasFactory<TransactionItemFactory> */
    use HasFactory;

    protected function casts(): array
    {
        return [
            'quantity' => 'integer',
            'price' => 'decimal:4',
            'subtotal' => 'decimal:4',
        ];
    }

    /** Get the transaction that contains this item. */
    public function transaction(): BelongsTo
    {
        return $this->belongsTo(Transaction::class);
    }

    /** Get the category assigned to this item, if any. */
    public function category(): BelongsTo
    {
        return $this->belongsTo(Category::class);
    }

    /** Get the person-level shares assigned from this item. */
    public function allocations(): HasMany
    {
        return $this->hasMany(TransactionItemAllocation::class);
    }
}
