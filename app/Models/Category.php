<?php

namespace App\Models;

use Database\Factories\CategoryFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

/**
 * Represents a user-defined income or expense category.
 *
 * Categories can organize transactions, receipt items, budgets, and quick
 * templates.
 */
#[Fillable(['user_id', 'name', 'type', 'icon', 'color'])]
class Category extends Model
{
    /** @use HasFactory<CategoryFactory> */
    use HasFactory;

    /** Get the user who owns this category. */
    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    /** Get budgets that use this category. */
    public function budgets(): HasMany
    {
        return $this->hasMany(Budget::class);
    }

    /** Get transactions assigned to this category. */
    public function transactions(): HasMany
    {
        return $this->hasMany(Transaction::class);
    }

    /** Get transaction items assigned to this category. */
    public function transactionItems(): HasMany
    {
        return $this->hasMany(TransactionItem::class);
    }

    /** Get quick templates that use this category. */
    public function quickTemplates(): HasMany
    {
        return $this->hasMany(QuickTemplate::class);
    }
}
