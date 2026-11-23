<?php

namespace Database\Factories;

use App\Models\Debt;
use App\Models\DebtClosure;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<DebtClosure>
 */
class DebtClosureFactory extends Factory
{
    /**
     * Define the model's default state.
     *
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'debt_id' => Debt::factory(),
            'amount_written_off' => 10000,
            'reason' => 'Closed manually',
            'closed_at' => now(),
        ];
    }
}
