<?php

namespace Database\Factories;

use App\Models\Person;
use App\Models\TransactionItem;
use App\Models\TransactionItemAllocation;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<TransactionItemAllocation>
 */
class TransactionItemAllocationFactory extends Factory
{
    /**
     * Define the model's default state.
     *
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'transaction_item_id' => TransactionItem::factory(),
            'person_id' => Person::factory(),
            'allocated_amount' => 10000,
        ];
    }
}
