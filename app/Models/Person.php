<?php

namespace App\Models;

use Database\Factories\PersonFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

/**
 * Represents a person associated with a user, such as a friend involved in a
 * receivable, payable, or split bill.
 *
 * Debt records remain separate while the application can summarize them by
 * person.
 */
#[Fillable(['user_id', 'name', 'notes'])]
class Person extends Model
{
    /** @use HasFactory<PersonFactory> */
    use HasFactory;

    /** Get the user who owns this contact. */
    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    /** Get debt records involving this person. */
    public function debts(): HasMany
    {
        return $this->hasMany(Debt::class);
    }

    /** Get transactions associated with this person. */
    public function transactions(): HasMany
    {
        return $this->hasMany(Transaction::class);
    }

    /** Get transaction item shares assigned to this person. */
    public function itemAllocations(): HasMany
    {
        return $this->hasMany(TransactionItemAllocation::class);
    }
}
