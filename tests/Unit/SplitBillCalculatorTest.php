<?php

namespace Tests\Unit;

use App\Services\SplitBillCalculator;
use InvalidArgumentException;
use PHPUnit\Framework\TestCase;

class SplitBillCalculatorTest extends TestCase
{
    public function test_calculates_proportional_tax_and_service_matching_erd_example(): void
    {
        $calculator = new SplitBillCalculator;

        // Matches Notion ERD example: Coffee 40,000 (self) + Fried Rice 60,000 (Budi),
        // Tax 10,000 (10%), Service 5,000 (5%), Total 115,000.
        $result = $calculator->calculate(
            items: [
                ['subtotal' => '40000', 'allocations' => []],
                ['subtotal' => '60000', 'allocations' => [['person_id' => 7, 'allocated_amount' => '60000']]],
            ],
            taxAmount: '10000',
            serviceAmount: '5000',
            totalAmount: '115000',
        );

        $this->assertSame('46000.0000', $result['self']['total']);
        $this->assertSame('4000.0000', $result['self']['tax']);
        $this->assertSame('2000.0000', $result['self']['service']);

        $this->assertSame('69000.0000', $result['people'][7]['total']);
        $this->assertSame('6000.0000', $result['people'][7]['tax']);
        $this->assertSame('3000.0000', $result['people'][7]['service']);
    }

    public function test_reconciles_odd_rounding_residual_so_shares_sum_exactly_to_total(): void
    {
        $calculator = new SplitBillCalculator;

        $result = $calculator->calculate(
            items: [
                ['subtotal' => '10000', 'allocations' => []],
                ['subtotal' => '10000', 'allocations' => [['person_id' => 1, 'allocated_amount' => '10000']]],
                ['subtotal' => '10000', 'allocations' => [['person_id' => 2, 'allocated_amount' => '10000']]],
            ],
            taxAmount: '100',
            serviceAmount: '0',
            totalAmount: '30100',
        );

        $sum = bcadd(
            $result['self']['total'],
            bcadd($result['people'][1]['total'], $result['people'][2]['total'], 4),
            4,
        );

        $this->assertSame('30100.0000', $sum);
    }

    public function test_rejects_allocations_exceeding_item_subtotal(): void
    {
        $calculator = new SplitBillCalculator;

        $this->expectException(InvalidArgumentException::class);

        $calculator->calculate(
            items: [
                ['subtotal' => '50000', 'allocations' => [['person_id' => 1, 'allocated_amount' => '60000']]],
            ],
            taxAmount: '0',
            serviceAmount: '0',
            totalAmount: '50000',
        );
    }

    public function test_rejects_mismatched_receipt_total(): void
    {
        $calculator = new SplitBillCalculator;

        $this->expectException(InvalidArgumentException::class);

        $calculator->calculate(
            items: [
                ['subtotal' => '50000', 'allocations' => [['person_id' => 1, 'allocated_amount' => '25000']]],
            ],
            taxAmount: '5000',
            serviceAmount: '0',
            totalAmount: '99999',
        );
    }
}
