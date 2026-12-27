<?php

namespace App\Http\Controllers;

use App\Http\Requests\Budget\StoreBudgetRequest;
use App\Http\Requests\Budget\UpdateBudgetRequest;
use App\Models\Budget;
use App\Services\BudgetService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;
use Inertia\Inertia;
use Inertia\Response;

class BudgetController extends Controller
{
    public function __construct(
        private readonly BudgetService $budgetService,
    ) {}

    public function index(Request $request): Response
    {
        $user = $request->user();
        $month = (int) ($request->integer('month') ?: now()->month);
        $year = (int) ($request->integer('year') ?: now()->year);
        $currency = strtoupper((string) ($request->string('currency')->trim() ?: 'IDR'));

        $budgets = $this->budgetService->listEvaluated($user, $month, $year, $currency);

        $totalLimit = '0.0000';
        $totalSpent = '0.0000';

        foreach ($budgets as $budget) {
            $totalLimit = bcadd($totalLimit, (string) $budget['limit'], 4);
            $totalSpent = bcadd($totalSpent, (string) $budget['spent'], 4);
        }

        $expenseCategories = $user->categories()
            ->where('type', 'expense')
            ->orderBy('name')
            ->get(['id', 'name', 'icon', 'color']);

        return Inertia::render('Budgets/Index', [
            'budgets' => $budgets,
            'summary' => [
                'total_limit' => $totalLimit,
                'total_spent' => $totalSpent,
                'total_remaining' => bcsub($totalLimit, $totalSpent, 4),
                'usage_percent' => bccomp($totalLimit, '0', 4) > 0
                    ? round((float) bcmul(bcdiv($totalSpent, $totalLimit, 6), '100', 4), 2)
                    : 0.0,
            ],
            'expenseCategories' => $expenseCategories,
            'filters' => [
                'month' => $month,
                'year' => $year,
                'currency_code' => $currency,
            ],
        ]);
    }

    public function store(StoreBudgetRequest $request): RedirectResponse
    {
        $this->budgetService->create($request->user(), $request->validated());

        return back()->with('success', __('messages.budget_created'));
    }

    public function update(UpdateBudgetRequest $request, Budget $budget): RedirectResponse
    {
        $this->budgetService->update($budget, $request->validated());

        return back()->with('success', __('messages.budget_updated'));
    }

    public function destroy(Budget $budget): RedirectResponse
    {
        Gate::authorize('delete', $budget);
        $this->budgetService->delete($budget);

        return back()->with('success', __('messages.budget_deleted'));
    }
}
