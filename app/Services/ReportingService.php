<?php

namespace App\Services;

use App\Models\Category;
use App\Models\Transaction;
use App\Models\User;
use Carbon\CarbonImmutable;

/**
 * Computes income/expense reports, category spending, multi-month trends, and CSV exports (SF-13).
 *
 * Strictly includes only classification IN ('income', 'expense') so opening balances,
 * internal transfers, and debt settlements ('other') are never double-counted.
 */
class ReportingService
{
    private const SCALE = 4;

    /**
     * Aggregate expense spending per category for a given month, year, and currency.
     *
     * For itemized multi-category receipts, tax and service charges are distributed
     * proportionally across each item's category (falling back to the parent category).
     *
     * @return array<int, string> Map of category_id => decimal spent string (scale 4)
     */
    public function expenseByCategoryForPeriod(User $user, int $month, int $year, string $currencyCode = 'IDR'): array
    {
        return $this->aggregateByCategoryForPeriod($user, $month, $year, Transaction::CLASSIFICATION_EXPENSE, $currencyCode);
    }

    /**
     * Compute monthly income, expense, net cashflow, savings rate, and prior-month comparison.
     *
     * @return array{
     *     currency_code: string,
     *     month: int,
     *     year: int,
     *     income: string,
     *     expense: string,
     *     net: string,
     *     savings_rate: float,
     *     previous_income: string,
     *     previous_expense: string,
     *     expense_change_percent: float|null
     * }
     */
    public function monthlySummary(User $user, int $month, int $year, string $currencyCode = 'IDR'): array
    {
        $currency = strtoupper($currencyCode);
        $currentTotals = $this->periodTotals($user, $month, $year, $currency);

        $previousDate = CarbonImmutable::create($year, $month, 1)->subMonth();
        $previousTotals = $this->periodTotals($user, $previousDate->month, $previousDate->year, $currency);

        $income = $currentTotals['income'];
        $expense = $currentTotals['expense'];
        $net = bcsub($income, $expense, self::SCALE);

        $savingsRate = bccomp($income, '0', self::SCALE) > 0
            ? round((float) bcmul(bcdiv($net, $income, 6), '100', 4), 2)
            : 0.0;

        $expenseChangePercent = null;

        if (bccomp($previousTotals['expense'], '0', self::SCALE) > 0) {
            $diff = bcsub($expense, $previousTotals['expense'], self::SCALE);
            $expenseChangePercent = round((float) bcmul(bcdiv($diff, $previousTotals['expense'], 6), '100', 4), 2);
        }

        return [
            'currency_code' => $currency,
            'month' => $month,
            'year' => $year,
            'income' => $income,
            'expense' => $expense,
            'net' => $net,
            'savings_rate' => $savingsRate,
            'previous_income' => $previousTotals['income'],
            'previous_expense' => $previousTotals['expense'],
            'expense_change_percent' => $expenseChangePercent,
        ];
    }

    /**
     * Build category distribution breakdown with percentages and metadata for charts.
     *
     * @return array<int, array{category_id: int|null, name: string, icon: string|null, color: string, amount: string, percentage: float}>
     */
    public function categoryBreakdown(User $user, int $month, int $year, string $type = 'expense', string $currencyCode = 'IDR'): array
    {
        $totalsByCategory = $this->aggregateByCategoryForPeriod($user, $month, $year, $type, $currencyCode);

        if ($totalsByCategory === []) {
            return [];
        }

        $grandTotal = '0.0000';

        foreach ($totalsByCategory as $amount) {
            $grandTotal = bcadd($grandTotal, $amount, self::SCALE);
        }

        $categoryIds = array_values(array_filter(array_keys($totalsByCategory), fn (int $id): bool => $id > 0));
        $categories = Category::query()
            ->where('user_id', $user->id)
            ->whereIn('id', $categoryIds)
            ->get()
            ->keyBy('id');

        $fallbackPalette = ['#eab07d', '#7ec49b', '#e8c468', '#a89b8c', '#c792ea', '#e07a6c', '#82aaff'];
        $rows = [];
        $colorIndex = 0;

        foreach ($totalsByCategory as $categoryId => $amount) {
            $category = $categoryId > 0 ? $categories->get($categoryId) : null;
            $percentage = bccomp($grandTotal, '0', self::SCALE) > 0
                ? round((float) bcmul(bcdiv($amount, $grandTotal, 6), '100', 4), 2)
                : 0.0;

            $rows[] = [
                'category_id' => $categoryId > 0 ? $categoryId : null,
                'name' => $category?->name ?? 'Uncategorized',
                'icon' => $category?->icon,
                'color' => $category?->color ?: $fallbackPalette[$colorIndex % count($fallbackPalette)],
                'amount' => $amount,
                'percentage' => $percentage,
            ];

            $colorIndex++;
        }

        usort($rows, fn (array $a, array $b): int => bccomp($b['amount'], $a['amount'], self::SCALE));

        return $rows;
    }

    /**
     * Build a multi-month income vs expense trend series without dialect-specific SQL functions.
     *
     * @return array<int, array{month: int, year: int, key: string, income: string, expense: string, net: string}>
     */
    public function monthlyTrend(User $user, int $months = 6, string $currencyCode = 'IDR', ?int $endMonth = null, ?int $endYear = null): array
    {
        $months = max(1, min(24, $months));
        $currency = strtoupper($currencyCode);
        $endDate = CarbonImmutable::create($endYear ?? now()->year, $endMonth ?? now()->month, 1)->endOfMonth();
        $startDate = $endDate->startOfMonth()->subMonths($months - 1);

        $buckets = [];

        for ($offset = 0; $offset < $months; $offset++) {
            $cursor = $startDate->addMonths($offset);
            $key = $cursor->format('Y-m');
            $buckets[$key] = [
                'month' => $cursor->month,
                'year' => $cursor->year,
                'key' => $key,
                'income' => '0.0000',
                'expense' => '0.0000',
                'net' => '0.0000',
            ];
        }

        $transactions = Transaction::query()
            ->select(['date', 'classification', 'total_amount'])
            ->where('user_id', $user->id)
            ->where('currency_code', $currency)
            ->whereIn('classification', [Transaction::CLASSIFICATION_INCOME, Transaction::CLASSIFICATION_EXPENSE])
            ->whereBetween('date', [$startDate->toDateString(), $endDate->toDateString()])
            ->get();

        foreach ($transactions as $transaction) {
            $key = $transaction->date->format('Y-m');

            if (! isset($buckets[$key])) {
                continue;
            }

            if ($transaction->classification === Transaction::CLASSIFICATION_INCOME) {
                $buckets[$key]['income'] = bcadd($buckets[$key]['income'], (string) $transaction->total_amount, self::SCALE);
            } else {
                $buckets[$key]['expense'] = bcadd($buckets[$key]['expense'], (string) $transaction->total_amount, self::SCALE);
            }
        }

        foreach ($buckets as $key => $bucket) {
            $buckets[$key]['net'] = bcsub($bucket['income'], $bucket['expense'], self::SCALE);
        }

        return array_values($buckets);
    }

    /**
     * Build a CSV string of income and expense transactions for the selected period.
     */
    public function exportTransactionsCsv(User $user, int $month, int $year, string $currencyCode = 'IDR'): string
    {
        [$startDate, $endDate] = $this->monthBounds($month, $year);
        $currency = strtoupper($currencyCode);

        $transactions = Transaction::query()
            ->with(['account:id,name', 'category:id,name', 'items:id,transaction_id,item_name,quantity,price,subtotal'])
            ->where('user_id', $user->id)
            ->where('currency_code', $currency)
            ->whereIn('classification', [Transaction::CLASSIFICATION_INCOME, Transaction::CLASSIFICATION_EXPENSE])
            ->whereBetween('date', [$startDate, $endDate])
            ->orderBy('date')
            ->orderBy('id')
            ->get();

        $handle = fopen('php://temp', 'r+');
        fputcsv($handle, ['Date', 'Type', 'Category', 'Account', 'Description', 'Currency', 'Subtotal', 'Tax', 'Service', 'Total', 'Source']);

        foreach ($transactions as $transaction) {
            fputcsv($handle, [
                $transaction->date->toDateString(),
                $transaction->classification,
                $transaction->category?->name ?? 'Uncategorized',
                $transaction->account?->name ?? 'No Account',
                $transaction->description ?? '',
                $transaction->currency_code,
                $transaction->subtotal_amount,
                $transaction->tax_amount,
                $transaction->service_amount,
                $transaction->total_amount,
                $transaction->source,
            ]);
        }

        rewind($handle);
        $csv = (string) stream_get_contents($handle);
        fclose($handle);

        return $csv;
    }

    /**
     * Compute aggregate income and expense totals for one month/year/currency.
     *
     * @return array{income: string, expense: string}
     */
    private function periodTotals(User $user, int $month, int $year, string $currencyCode): array
    {
        [$startDate, $endDate] = $this->monthBounds($month, $year);

        $rows = Transaction::query()
            ->selectRaw('classification, SUM(total_amount) as aggregate_total')
            ->where('user_id', $user->id)
            ->where('currency_code', $currencyCode)
            ->whereIn('classification', [Transaction::CLASSIFICATION_INCOME, Transaction::CLASSIFICATION_EXPENSE])
            ->whereBetween('date', [$startDate, $endDate])
            ->groupBy('classification')
            ->pluck('aggregate_total', 'classification');

        return [
            'income' => bcadd((string) ($rows[Transaction::CLASSIFICATION_INCOME] ?? '0'), '0', self::SCALE),
            'expense' => bcadd((string) ($rows[Transaction::CLASSIFICATION_EXPENSE] ?? '0'), '0', self::SCALE),
        ];
    }

    /**
     * Aggregate spending/income by category, proportionally allocating tax/service across receipt items.
     *
     * @return array<int, string> Key 0 represents uncategorized entries
     */
    private function aggregateByCategoryForPeriod(User $user, int $month, int $year, string $classification, string $currencyCode): array
    {
        [$startDate, $endDate] = $this->monthBounds($month, $year);
        $currency = strtoupper($currencyCode);

        $transactions = Transaction::query()
            ->with(['items:id,transaction_id,category_id,subtotal'])
            ->select(['id', 'category_id', 'subtotal_amount', 'total_amount'])
            ->where('user_id', $user->id)
            ->where('currency_code', $currency)
            ->where('classification', $classification)
            ->whereBetween('date', [$startDate, $endDate])
            ->get();

        $totals = [];

        foreach ($transactions as $transaction) {
            if ($transaction->items->isEmpty() || bccomp((string) $transaction->subtotal_amount, '0', self::SCALE) <= 0) {
                $key = (int) ($transaction->category_id ?? 0);
                $totals[$key] = bcadd($totals[$key] ?? '0.0000', (string) $transaction->total_amount, self::SCALE);

                continue;
            }

            $itemsSubtotal = '0.0000';

            foreach ($transaction->items as $item) {
                $itemsSubtotal = bcadd($itemsSubtotal, (string) $item->subtotal, self::SCALE);
            }

            if (bccomp($itemsSubtotal, '0', self::SCALE) <= 0) {
                $key = (int) ($transaction->category_id ?? 0);
                $totals[$key] = bcadd($totals[$key] ?? '0.0000', (string) $transaction->total_amount, self::SCALE);

                continue;
            }

            // Distribute tax and service proportionally by item subtotal so category totals reconcile exactly.
            $allocatedSum = '0.0000';
            $itemCount = $transaction->items->count();

            foreach ($transaction->items->values() as $index => $item) {
                $key = (int) ($item->category_id ?? $transaction->category_id ?? 0);

                if ($index === $itemCount - 1) {
                    $share = bcsub((string) $transaction->total_amount, $allocatedSum, self::SCALE);
                } else {
                    $ratio = bcdiv((string) $item->subtotal, $itemsSubtotal, 10);
                    $share = number_format(round((float) bcmul($ratio, (string) $transaction->total_amount, 10), 2), self::SCALE, '.', '');
                    $allocatedSum = bcadd($allocatedSum, $share, self::SCALE);
                }

                $totals[$key] = bcadd($totals[$key] ?? '0.0000', $share, self::SCALE);
            }
        }

        return $totals;
    }

    /**
     * Resolve inclusive start and end ISO date strings for a calendar month.
     *
     * @return array{0: string, 1: string}
     */
    private function monthBounds(int $month, int $year): array
    {
        $start = CarbonImmutable::create($year, $month, 1)->startOfMonth();

        return [$start->toDateString(), $start->endOfMonth()->toDateString()];
    }
}
