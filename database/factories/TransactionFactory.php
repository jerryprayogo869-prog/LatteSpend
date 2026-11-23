<?php

namespace Database\Factories;

use App\Models\Account;
use App\Models\Category;
use App\Models\Transaction;
use App\Models\User;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<Transaction>
 */
class TransactionFactory extends Factory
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
            'account_id' => Account::factory(),
            'destination_account_id' => null,
            'category_id' => Category::factory(),
            'person_id' => null,
            'direction' => 'outflow',
            'classification' => 'expense',
            'subtotal_amount' => 10000,
            'tax_amount' => 0,
            'service_amount' => 0,
            'total_amount' => 10000,
            'currency_code' => 'IDR',
            'description' => fake()->sentence(),
            'date' => fake()->date(),
            'source' => 'manual',
        ];
    }

    /**
     * Create a tracking-only transaction that is not linked to any account.
     */
    public function withoutAccount(): static
    {
        return $this->state(fn (array $attributes): array => [
            'account_id' => null,
            'destination_account_id' => null,
        ]);
    }
}
