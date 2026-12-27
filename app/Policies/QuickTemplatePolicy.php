<?php

namespace App\Policies;

use App\Models\QuickTemplate;
use App\Models\User;

class QuickTemplatePolicy
{
    /** Determine whether the user can view the quick template. */
    public function view(User $user, QuickTemplate $quickTemplate): bool
    {
        return $quickTemplate->user_id === $user->id;
    }

    /** Determine whether the user can create quick templates. */
    public function create(User $user): bool
    {
        return true;
    }

    /** Determine whether the user can update the quick template. */
    public function update(User $user, QuickTemplate $quickTemplate): bool
    {
        return $quickTemplate->user_id === $user->id;
    }

    /** Determine whether the user can delete the quick template. */
    public function delete(User $user, QuickTemplate $quickTemplate): bool
    {
        return $quickTemplate->user_id === $user->id;
    }
}
