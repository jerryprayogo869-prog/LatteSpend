<?php

namespace Tests\Unit;

use App\Services\BudgetEvaluator;
use PHPUnit\Framework\TestCase;

class BudgetEvaluatorTest extends TestCase
{
    public function test_marks_usage_below_80_percent_as_safe(): void
    {
        $evaluator = new BudgetEvaluator;

        $result = $evaluator->evaluate('1000000', '799999');

        $this->assertSame(BudgetEvaluator::STATUS_SAFE, $result['status']);
        $this->assertSame('200001.0000', $result['remaining']);
    }

    public function test_marks_usage_between_80_and_below_100_percent_as_warning(): void
    {
        $evaluator = new BudgetEvaluator;

        $atEighty = $evaluator->evaluate('1000000', '800000');
        $belowHundred = $evaluator->evaluate('1000000', '999999');

        $this->assertSame(BudgetEvaluator::STATUS_WARNING, $atEighty['status']);
        $this->assertSame(BudgetEvaluator::STATUS_WARNING, $belowHundred['status']);
    }

    public function test_marks_usage_at_or_above_100_percent_as_overbudget(): void
    {
        $evaluator = new BudgetEvaluator;

        $exact = $evaluator->evaluate('1000000', '1000000');
        $exceeded = $evaluator->evaluate('1000000', '1250000');

        $this->assertSame(BudgetEvaluator::STATUS_OVERBUDGET, $exact['status']);
        $this->assertSame(BudgetEvaluator::STATUS_OVERBUDGET, $exceeded['status']);
        $this->assertSame('-250000.0000', $exceeded['remaining']);
    }
}
