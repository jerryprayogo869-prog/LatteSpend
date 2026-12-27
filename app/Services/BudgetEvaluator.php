<?php

namespace App\Services;

/**
 * Pure evaluator for monthly category budgets (System Flow SF-07).
 *
 * Status thresholds:
 * - safe: usage < 80%
 * - warning: 80% <= usage < 100%
 * - overbudget: usage >= 100%
 */
class BudgetEvaluator
{
    public const STATUS_SAFE = 'safe';

    public const STATUS_WARNING = 'warning';

    public const STATUS_OVERBUDGET = 'overbudget';

    private const SCALE = 4;

    /**
     * Evaluate a budget's utilization percentage, remaining allowance, and status.
     *
     * @return array{limit: string, spent: string, remaining: string, usage_percent: float, status: string}
     */
    public function evaluate(string $limit, string $spent): array
    {
        $normalizedLimit = $this->normalize($limit);
        $normalizedSpent = $this->normalize($spent);
        $remaining = bcsub($normalizedLimit, $normalizedSpent, self::SCALE);

        if (bccomp($normalizedLimit, '0', self::SCALE) <= 0) {
            return [
                'limit' => $normalizedLimit,
                'spent' => $normalizedSpent,
                'remaining' => $remaining,
                'usage_percent' => 0.0,
                'status' => self::STATUS_SAFE,
            ];
        }

        // Compute usage with extra precision so boundary checks at 80% and 100% never misclassify.
        $ratio = bcdiv($normalizedSpent, $normalizedLimit, 6);
        $percentString = bcmul($ratio, '100', 4);

        if (bccomp($percentString, '100', 4) >= 0) {
            $status = self::STATUS_OVERBUDGET;
        } elseif (bccomp($percentString, '80', 4) >= 0) {
            $status = self::STATUS_WARNING;
        } else {
            $status = self::STATUS_SAFE;
        }

        return [
            'limit' => $normalizedLimit,
            'spent' => $normalizedSpent,
            'remaining' => $remaining,
            'usage_percent' => round((float) $percentString, 2),
            'status' => $status,
        ];
    }

    /**
     * Normalize a decimal string to scale 4.
     */
    private function normalize(string $value): string
    {
        return bcadd($value, '0', self::SCALE);
    }
}
