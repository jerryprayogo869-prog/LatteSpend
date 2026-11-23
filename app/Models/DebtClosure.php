<?php

namespace App\Models;

use Database\Factories\DebtClosureFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/**
 * Records the remaining amount written off when a debt is closed without full
 * payment.
 */
#[Fillable(['debt_id', 'amount_written_off', 'reason', 'closed_at'])]
class DebtClosure extends Model
{
    /** @use HasFactory<DebtClosureFactory> */
    use HasFactory;

    protected function casts(): array
    {
        return [
            'amount_written_off' => 'decimal:4',
            'closed_at' => 'datetime',
        ];
    }

    /** Get the debt whose remaining balance was written off. */
    public function debt(): BelongsTo
    {
        return $this->belongsTo(Debt::class);
    }
}
