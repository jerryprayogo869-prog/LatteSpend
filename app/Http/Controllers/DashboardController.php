<?php

namespace App\Http\Controllers;

use App\Models\Debt;
use App\Models\Transaction;
use App\Services\AccountBalanceService;
use App\Services\BudgetService;
use App\Services\DebtService;
use App\Services\ReportingService;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class DashboardController extends Controller
{
    public function __construct(
        private readonly AccountBalanceService $balanceService,
        private readonly ReportingService $reportingService,
        private readonly BudgetService $budgetService,
        private readonly DebtService $debtService,
    ) {}

    /**
     * Render the LatteSpend financial summary dashboard (SF-11, SF-12, SF-13).
     */
    public function index(Request $request): Response
    {
        $user = $request->user();
        $month = (int) ($request->integer('month') ?: now()->month);
        $year = (int) ($request->integer('year') ?: now()->year);
        $currency = strtoupper((string) ($request->string('currency')->trim() ?: 'IDR'));

        $accounts = $user->accounts()
            ->whereNull('archived_at')
            ->orderBy('name')
            ->get(['id', 'name', 'type', 'currency_code']);

        $balances = $this->balanceService->balancesForUser($user);
        $netWorthByCurrency = $this->balanceService->netWorthByCurrency($user);

        $accountsWithBalances = $accounts->map(fn ($account): array => [
            'id' => $account->id,
            'name' => $account->name,
            'type' => $account->type,
            'currency_code' => $account->currency_code,
            'balance' => $balances[$account->id] ?? '0.0000',
        ])->values();

        $summary = $this->reportingService->monthlySummary($user, $month, $year, $currency);
        $budgets = $this->budgetService->listEvaluated($user, $month, $year, $currency);

        $openDebts = $user->debts()
            ->with(['settlements:id,debt_id,amount', 'closure:id,debt_id,amount_written_off'])
            ->whereIn('status', [Debt::STATUS_OPEN, Debt::STATUS_PARTIAL])
            ->where('currency_code', $currency)
            ->get();

        $activeReceivables = '0.0000';
        $activePayables = '0.0000';

        foreach ($openDebts as $debt) {
            $remaining = $this->debtService->remainingAmount($debt);

            if ($debt->type === Debt::TYPE_RECEIVABLE) {
                $activeReceivables = bcadd($activeReceivables, $remaining, 4);
            } else {
                $activePayables = bcadd($activePayables, $remaining, 4);
            }
        }

        $recentTransactions = Transaction::query()
            ->with([
                'account:id,name,currency_code',
                'destinationAccount:id,name,currency_code',
                'category:id,name,icon,color',
                'items:id,transaction_id,category_id,item_name,quantity,price,subtotal',
            ])
            ->where('user_id', $user->id)
            ->orderByDesc('date')
            ->orderByDesc('id')
            ->limit(5)
            ->get()
            ->map(fn (Transaction $tx): array => [
                'id' => $tx->id,
                'direction' => $tx->direction,
                'classification' => $tx->classification,
                'total_amount' => $tx->total_amount,
                'currency_code' => $tx->currency_code,
                'description' => $tx->description,
                'date' => $tx->date->toDateString(),
                'source' => $tx->source,
                'account' => $tx->account ? ['id' => $tx->account->id, 'name' => $tx->account->name] : null,
                'destination_account' => $tx->destinationAccount ? ['id' => $tx->destinationAccount->id, 'name' => $tx->destinationAccount->name] : null,
                'category' => $tx->category ? [
                    'id' => $tx->category->id,
                    'name' => $tx->category->name,
                    'icon' => $tx->category->icon,
                    'color' => $tx->category->color,
                ] : null,
                'items_count' => $tx->items->count(),
            ])->values();

        $templates = $user->quickTemplates()
            ->with(['category:id,name,type,icon,color', 'account:id,name,currency_code'])
            ->orderBy('name')
            ->limit(6)
            ->get()
            ->map(fn ($tpl): array => [
                'id' => $tpl->id,
                'name' => $tpl->name,
                'icon' => $tpl->icon,
                'amount' => $tpl->amount,
                'currency_code' => $tpl->currency_code,
                'description' => $tpl->description,
                'account' => $tpl->account ? ['id' => $tpl->account->id, 'name' => $tpl->account->name] : null,
                'category' => $tpl->category ? [
                    'id' => $tpl->category->id,
                    'name' => $tpl->category->name,
                    'type' => $tpl->category->type,
                    'icon' => $tpl->category->icon,
                ] : null,
            ])->values();

        $categories = $user->categories()
            ->orderBy('type')
            ->orderBy('name')
            ->get(['id', 'name', 'type', 'icon', 'color']);

        $people = $user->people()
            ->orderBy('name')
            ->get(['id', 'name']);

        return Inertia::render('Dashboard', [
            'period' => [
                'month' => $month,
                'year' => $year,
                'currency_code' => $currency,
            ],
            'accounts' => $accountsWithBalances,
            'netWorthByCurrency' => $netWorthByCurrency,
            'summary' => $summary,
            'budgets' => $budgets,
            'debtSummary' => [
                'receivables' => $activeReceivables,
                'payables' => $activePayables,
                'count' => $openDebts->count(),
            ],
            'recentTransactions' => $recentTransactions,
            'templates' => $templates,
            'categories' => $categories,
            'people' => $people,
        ]);
    }
}
