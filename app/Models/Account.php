<?php

namespace App\Models;

use Database\Factories\AccountFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

/**
 * Represents a user's financial account or wallet.
 *
 * The current balance is derived from related transactions and is not stored
 * on this model. Accounts may be archived after their balance reaches zero.
 */
#[Fillable(['user_id', 'name', 'type', 'currency_code', 'archived_at'])]
class Account extends Model
{
    /** @use HasFactory<AccountFactory> */
    use HasFactory;

    protected function casts(): array
    {
        return [
            'archived_at' => 'datetime',
        ];
    }

    /** Get the user who owns this account. */
    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    /** Get transactions that use this account as their source account. */
    public function transactions(): HasMany
    {
        return $this->hasMany(Transaction::class);
    }

    /** Get transfers that send funds to this account. */
    public function destinationTransactions(): HasMany
    {
        return $this->hasMany(Transaction::class, 'destination_account_id');
    }

    /** Get quick templates that use this account by default. */
    public function quickTemplates(): HasMany
    {
        return $this->hasMany(QuickTemplate::class);
    }
}
