<?php

namespace App\Models;

use Database\Factories\QuickTemplateFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/**
 * Stores reusable transaction defaults for a user's quick-add workflow.
 *
 * A template provides initial values for a new transaction and does not alter
 * transactions that were previously created from it. The preselected account
 * is optional to support tracking-only quick templates.
 */
#[Fillable(['user_id', 'category_id', 'account_id', 'name', 'icon', 'amount', 'currency_code', 'description'])]
class QuickTemplate extends Model
{
    /** @use HasFactory<QuickTemplateFactory> */
    use HasFactory;

    protected function casts(): array
    {
        return [
            'amount' => 'decimal:4',
        ];
    }

    /** Get the user who owns this quick template. */
    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    /** Get the category preselected by this template, if any. */
    public function category(): BelongsTo
    {
        return $this->belongsTo(Category::class);
    }

    /** Get the account preselected by this template, if any. */
    public function account(): BelongsTo
    {
        return $this->belongsTo(Account::class);
    }
}
