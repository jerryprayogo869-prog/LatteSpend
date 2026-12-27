<?php

namespace App\Policies;

use App\Models\Debt;
use App\Models\User;

class DebtPolicy
{
    /** Determine whether the user can view the debt record. */
    public function view(User $user, Debt $debt): bool
    {
        return $debt->user_id === $user->id;
    }

    /** Determine whether the user can create debt records. */
    public function create(User $user): bool
    {
        return true;
    }

    /** Determine whether the user can update the debt record. */
    public function update(User $user, Debt $debt): bool
    {
        return $debt->user_id === $user->id;
    }

    /** Determine whether the user can delete the debt record. */
    public function delete(User $user, Debt $debt): bool
    {
        return $debt->user_id === $user->id;
    }
}
