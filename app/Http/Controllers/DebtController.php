<?php

namespace App\Http\Controllers;

use App\Http\Requests\Debt\CloseDebtRequest;
use App\Http\Requests\Debt\SettleDebtRequest;
use App\Http\Requests\Debt\StoreDebtRequest;
use App\Models\Debt;
use App\Services\DebtService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;
use Inertia\Inertia;
use Inertia\Response;

class DebtController extends Controller
{
    public function __construct(
        private readonly DebtService $debtService,
    ) {}

    public function index(Request $request): Response
    {
        $user = $request->user();

        $debts = $user->debts()
            ->with([
                'person:id,name,notes',
                'sourceTransaction:id,description,date,total_amount,currency_code',
                'settlements.transaction:id,date,account_id,currency_code,description',
                'settlements.transaction.account:id,name',
                'closure:id,debt_id,amount_written_off,reason,closed_at',
            ])
            ->orderByRaw("CASE WHEN status IN ('open', 'partial') THEN 0 ELSE 1 END")
            ->orderByDesc('debt_date')
            ->orderByDesc('id')
            ->get()
            ->map(fn (Debt $debt): array => [
                'id' => $debt->id,
                'type' => $debt->type,
                'amount' => $debt->amount,
                'remaining_amount' => $this->debtService->remainingAmount($debt),
                'currency_code' => $debt->currency_code,
                'debt_date' => $debt->debt_date->toDateString(),
                'status' => $debt->status,
                'description' => $debt->description,
                'is_from_split' => $debt->source_transaction_id !== null,
                'source_transaction' => $debt->sourceTransaction ? [
                    'id' => $debt->sourceTransaction->id,
                    'description' => $debt->sourceTransaction->description,
                    'date' => $debt->sourceTransaction->date->toDateString(),
                ] : null,
                'person' => $debt->person ? [
                    'id' => $debt->person->id,
                    'name' => $debt->person->name,
                ] : null,
                'settlements' => $debt->settlements->map(fn ($settlement): array => [
                    'id' => $settlement->id,
                    'amount' => $settlement->amount,
                    'date' => $settlement->transaction?->date?->toDateString(),
                    'account_name' => $settlement->transaction?->account?->name,
                    'description' => $settlement->transaction?->description,
                ])->values(),
                'closure' => $debt->closure ? [
                    'amount_written_off' => $debt->closure->amount_written_off,
                    'reason' => $debt->closure->reason,
                    'closed_at' => $debt->closure->closed_at?->toIso8601String(),
                ] : null,
                'can_delete' => $debt->source_transaction_id === null
                    && $debt->settlements->isEmpty()
                    && $debt->closure === null,
            ])->values();

        $people = $user->people()
            ->withCount(['debts', 'transactions', 'itemAllocations'])
            ->orderBy('name')
            ->get()
            ->map(fn ($person): array => [
                'id' => $person->id,
                'name' => $person->name,
                'notes' => $person->notes,
                'debts_count' => $person->debts_count,
                'is_deletable' => ($person->debts_count + $person->transactions_count + $person->item_allocations_count) === 0,
            ])->values();

        $accounts = $user->accounts()
            ->whereNull('archived_at')
            ->orderBy('name')
            ->get(['id', 'name', 'currency_code']);

        $expenseCategories = $user->categories()
            ->where('type', 'expense')
            ->orderBy('name')
            ->get(['id', 'name', 'type', 'icon', 'color']);

        return Inertia::render('Debts/Index', [
            'debts' => $debts,
            'people' => $people,
            'accounts' => $accounts,
            'categories' => $expenseCategories,
        ]);
    }

    public function store(StoreDebtRequest $request): RedirectResponse
    {
        $this->debtService->create($request->user(), $request->validated());

        return back()->with('success', __('messages.debt_created'));
    }

    public function settle(SettleDebtRequest $request, Debt $debt): RedirectResponse
    {
        $this->debtService->settle($request->user(), $debt, $request->validated());

        return back()->with('success', __('messages.debt_settled'));
    }

    public function close(CloseDebtRequest $request, Debt $debt): RedirectResponse
    {
        $this->debtService->close($debt, $request->validated('reason'));

        return back()->with('success', __('messages.debt_closed'));
    }

    public function destroy(Debt $debt): RedirectResponse
    {
        Gate::authorize('delete', $debt);
        $this->debtService->delete($debt);

        return back()->with('success', __('messages.debt_deleted'));
    }
}
