<?php

namespace Database\Factories;

use App\Models\Debt;
use App\Models\Person;
use App\Models\User;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<Debt>
 */
class DebtFactory extends Factory
{
    /**
     * Define the model's default state.
     *
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'user_id' => User::factory(),
            'person_id' => Person::factory(),
            'source_transaction_id' => null,
            'type' => 'receivable',
            'amount' => 10000,
            'currency_code' => 'IDR',
            'debt_date' => fake()->date(),
            'status' => 'open',
            'description' => fake()->sentence(),
        ];
    }
}
