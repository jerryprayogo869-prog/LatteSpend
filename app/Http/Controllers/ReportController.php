<?php

namespace App\Http\Controllers;

use App\Services\ReportingService;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;
use Symfony\Component\HttpFoundation\StreamedResponse;

class ReportController extends Controller
{
    public function __construct(
        private readonly ReportingService $reportingService,
    ) {}

    public function index(Request $request): Response
    {
        $user = $request->user();
        $month = (int) ($request->integer('month') ?: now()->month);
        $year = (int) ($request->integer('year') ?: now()->year);
        $currency = strtoupper((string) ($request->string('currency')->trim() ?: 'IDR'));
        $type = $request->string('type')->toString() === 'income' ? 'income' : 'expense';

        return Inertia::render('Reports/Index', [
            'summary' => $this->reportingService->monthlySummary($user, $month, $year, $currency),
            'trend' => $this->reportingService->monthlyTrend($user, 6, $currency, $month, $year),
            'categoryBreakdown' => $this->reportingService->categoryBreakdown($user, $month, $year, $type, $currency),
            'filters' => [
                'month' => $month,
                'year' => $year,
                'currency_code' => $currency,
                'type' => $type,
            ],
        ]);
    }

    /**
     * Stream a CSV export of income and expense transactions for the selected period.
     */
    public function export(Request $request): StreamedResponse
    {
        $user = $request->user();
        $month = (int) ($request->integer('month') ?: now()->month);
        $year = (int) ($request->integer('year') ?: now()->year);
        $currency = strtoupper((string) ($request->string('currency')->trim() ?: 'IDR'));

        $csv = $this->reportingService->exportTransactionsCsv($user, $month, $year, $currency);
        $filename = sprintf('lattespend-report-%04d-%02d-%s.csv', $year, $month, strtolower($currency));

        return response()->streamDownload(function () use ($csv): void {
            echo $csv;
        }, $filename, [
            'Content-Type' => 'text/csv; charset=UTF-8',
        ]);
    }
}
