<?php

namespace App\Models;

// use Illuminate\Contracts\Auth\MustVerifyEmail;
use Database\Factories\UserFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Attributes\Hidden;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;
use Laravel\Sanctum\HasApiTokens;

/**
 * Represents an authenticated Latte Spend user and the owner of their
 * financial records.
 */
#[Fillable(['name', 'email', 'password', 'is_onboarded'])]
#[Hidden(['password', 'remember_token'])]
class User extends Authenticatable
{
    /** @use HasFactory<UserFactory> */
    use HasApiTokens, HasFactory, Notifiable;

    /**
     * Get the attributes that should be cast.
     *
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'email_verified_at' => 'datetime',
            'password' => 'hashed',
            'is_onboarded' => 'boolean',
        ];
    }

    /** Get the user's financial accounts. */
    public function accounts(): HasMany
    {
        return $this->hasMany(Account::class);
    }

    /** Get the people saved by the user. */
    public function people(): HasMany
    {
        return $this->hasMany(Person::class);
    }

    /** Get the user's transaction categories. */
    public function categories(): HasMany
    {
        return $this->hasMany(Category::class);
    }

    /** Get the user's category budgets. */
    public function budgets(): HasMany
    {
        return $this->hasMany(Budget::class);
    }

    /** Get the user's financial transactions. */
    public function transactions(): HasMany
    {
        return $this->hasMany(Transaction::class);
    }

    /** Get the user's receivable and payable records. */
    public function debts(): HasMany
    {
        return $this->hasMany(Debt::class);
    }

    /** Get the user's reusable quick-entry templates. */
    public function quickTemplates(): HasMany
    {
        return $this->hasMany(QuickTemplate::class);
    }
}
