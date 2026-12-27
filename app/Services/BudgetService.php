<?php

namespace App\Services;

use App\Models\Budget;
use App\Models\Category;
use App\Models\User;
use Illuminate\Validation\ValidationException;

/**
 * Manages monthly category spending budgets and derives live usage statuses (SF-07).
 */
class BudgetService
{
    private const SCALE = 4;

    public function __construct(
        private readonly ReportingService $reportingService,
        private readonly BudgetEvaluator $evaluator,
    ) {}

    /**
     * Create a unique monthly budget for an owned expense category.
     *
     * @param  array<string, mixed>  $data
     */
    public function create(User $user, array $data): Budget
    {
        $category = Category::query()
            ->where('user_id', $user->id)
            ->find($data['category_id']);

        if (! $category || $category->type !== 'expense') {
            throw ValidationException::withMessages([
                'category_id' => [__('messages.budget_expense_category_only')],
            ]);
        }

        $currency = strtoupper((string) ($data['currency_code'] ?? 'IDR'));
        $month = (int) $data['month'];
        $year = (int) $data['year'];

        $exists = Budget::query()
            ->where('user_id', $user->id)
            ->where('category_id', $category->id)
            ->where('month', $month)
            ->where('year', $year)
            ->where('currency_code', $currency)
            ->exists();

        if ($exists) {
            throw ValidationException::withMessages([
                'category_id' => [__('messages.budget_already_exists')],
            ]);
        }

        return Budget::query()->create([
            'user_id' => $user->id,
            'category_id' => $category->id,
            'amount' => number_format((float) $data['amount'], self::SCALE, '.', ''),
            'currency_code' => $currency,
            'month' => $month,
            'year' => $year,
        ]);
    }

    /**
     * Update a budget's allocated limit.
     *
     * @param  array{amount: numeric-string|int|float}  $data
     */
    public function update(Budget $budget, array $data): Budget
    {
        $budget->update([
            'amount' => number_format((float) $data['amount'], self::SCALE, '.', ''),
        ]);

        return $budget->refresh();
    }

    /**
     * Delete a budget record.
     */
    public function delete(Budget $budget): void
    {
        $budget->delete();
    }

    /**
     * Return all budgets for the given period enriched with live derived usage and status.
     *
     * @return array<int, array<string, mixed>>
     */
    public function listEvaluated(User $user, int $month, int $year, string $currencyCode = 'IDR'): array
    {
        $currency = strtoupper($currencyCode);
        $spentByCategory = $this->reportingService->expenseByCategoryForPeriod($user, $month, $year, $currency);

        $budgets = Budget::query()
            ->with('category:id,name,type,icon,color')
            ->where('user_id', $user->id)
            ->where('month', $month)
            ->where('year', $year)
            ->where('currency_code', $currency)
            ->get()
            ->sortBy(fn (Budget $budget): string => strtolower($budget->category?->name ?? ''))
            ->values();

        return $budgets->map(function (Budget $budget) use ($spentByCategory): array {
            $spent = $spentByCategory[$budget->category_id] ?? '0.0000';
            $evaluation = $this->evaluator->evaluate((string) $budget->amount, $spent);

            return [
                'id' => $budget->id,
                'category_id' => $budget->category_id,
                'category' => $budget->category ? [
                    'id' => $budget->category->id,
                    'name' => $budget->category->name,
                    'icon' => $budget->category->icon,
                    'color' => $budget->category->color,
                ] : null,
                'currency_code' => $budget->currency_code,
                'month' => $budget->month,
                'year' => $budget->year,
                ...$evaluation,
            ];
        })->all();
    }
}
