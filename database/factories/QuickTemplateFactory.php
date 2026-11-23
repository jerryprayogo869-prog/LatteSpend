<?php

namespace Database\Factories;

use App\Models\Account;
use App\Models\Category;
use App\Models\QuickTemplate;
use App\Models\User;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<QuickTemplate>
 */
class QuickTemplateFactory extends Factory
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
            'category_id' => Category::factory(),
            'account_id' => Account::factory(),
            'name' => fake()->words(2, true),
            'icon' => null,
            'amount' => 10000,
            'currency_code' => 'IDR',
            'description' => null,
        ];
    }

    /**
     * Create a quick template without a preselected account.
     */
    public function withoutAccount(): static
    {
        return $this->state(fn (array $attributes): array => [
            'account_id' => null,
        ]);
    }
}
