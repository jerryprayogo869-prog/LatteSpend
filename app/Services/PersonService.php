<?php

namespace App\Services;

use App\Models\Person;
use App\Models\User;
use Illuminate\Validation\ValidationException;

/**
 * Manages contacts involved in debts, receivables, and split bills.
 */
class PersonService
{
    /**
     * Create a new contact owned by the given user.
     *
     * @param  array{name: string, notes?: string|null}  $data
     */
    public function create(User $user, array $data): Person
    {
        return Person::query()->create([
            'user_id' => $user->id,
            'name' => trim($data['name']),
            'notes' => isset($data['notes']) ? trim((string) $data['notes']) : null,
        ]);
    }

    /**
     * Update an existing contact.
     *
     * @param  array{name: string, notes?: string|null}  $data
     */
    public function update(Person $person, array $data): Person
    {
        $person->update([
            'name' => trim($data['name']),
            'notes' => isset($data['notes']) ? trim((string) $data['notes']) : null,
        ]);

        return $person;
    }

    /**
     * Delete a contact only when no debts, transactions, or split allocations reference them.
     */
    public function delete(Person $person): void
    {
        $isReferenced = $person->debts()->exists()
            || $person->transactions()->exists()
            || $person->itemAllocations()->exists();

        if ($isReferenced) {
            throw ValidationException::withMessages([
                'person' => [__('messages.person_delete_in_use')],
            ]);
        }

        $person->delete();
    }
}
