<?php

namespace App\Policies;

use App\Models\Person;
use App\Models\User;

class PersonPolicy
{
    /** Determine whether the user can view the contact. */
    public function view(User $user, Person $person): bool
    {
        return $person->user_id === $user->id;
    }

    /** Determine whether the user can create contacts. */
    public function create(User $user): bool
    {
        return true;
    }

    /** Determine whether the user can update the contact. */
    public function update(User $user, Person $person): bool
    {
        return $person->user_id === $user->id;
    }

    /** Determine whether the user can delete the contact. */
    public function delete(User $user, Person $person): bool
    {
        return $person->user_id === $user->id;
    }
}
