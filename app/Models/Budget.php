<?php

namespace App\Models;

use Database\Factories\BudgetFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/**
 * Represents a spending limit for one category, month, year, and currency.
 *
 * Budget usage is calculated from matching expense transactions rather than
 * stored as a running total.
 */
#[Fillable(['user_id', 'category_id', 'amount', 'currency_code', 'month', 'year'])]
class Budget extends Model
{
    /** @use HasFactory<BudgetFactory> */
    use HasFactory;

    protected function casts(): array
    {
        return [
            'amount' => 'decimal:4',
            'month' => 'integer',
            'year' => 'integer',
        ];
    }

    /** Get the user who owns this budget. */
    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    /** Get the category whose spending is limited by this budget. */
    public function category(): BelongsTo
    {
        return $this->belongsTo(Category::class);
    }
}
