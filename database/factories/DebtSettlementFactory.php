<?php

namespace Database\Factories;

use App\Models\Debt;
use App\Models\DebtSettlement;
use App\Models\Transaction;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<DebtSettlement>
 */
class DebtSettlementFactory extends Factory
{
    /**
     * Define the model's default state.
     *
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'transaction_id' => Transaction::factory()->state([
                'direction' => 'inflow',
                'classification' => 'income',
                'category_id' => null,
            ]),
            'debt_id' => Debt::factory(),
            'amount' => 10000,
        ];
    }
}
