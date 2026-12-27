<?php

namespace App\Http\Controllers;

use App\Http\Requests\Account\StoreAccountRequest;
use App\Http\Requests\Account\UpdateAccountRequest;
use App\Models\Account;
use App\Services\AccountBalanceService;
use App\Services\AccountService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;
use Inertia\Inertia;
use Inertia\Response;

class AccountController extends Controller
{
    public function __construct(
        private readonly AccountService $accountService,
        private readonly AccountBalanceService $balanceService,
    ) {}

    /**
     * List active and archived accounts with derived balances and net worth totals.
     */
    public function index(Request $request): Response
    {
        $user = $request->user();
        $asOfDate = $request->filled('as_of_date') ? (string) $request->string('as_of_date') : null;

        $accounts = $user->accounts()
            ->withCount(['transactions', 'destinationTransactions'])
            ->orderByRaw('archived_at IS NOT NULL')
            ->orderBy('name')
            ->get();

        $balances = $this->balanceService->balancesForUser($user, $asOfDate, includeArchived: true);
        $netWorthByCurrency = $this->balanceService->netWorthByCurrency($user, $asOfDate, includeArchived: false);

        return Inertia::render('Accounts/Index', [
            'accounts' => $accounts->map(fn (Account $account): array => [
                'id' => $account->id,
                'name' => $account->name,
                'type' => $account->type,
                'currency_code' => $account->currency_code,
                'archived_at' => $account->archived_at?->toIso8601String(),
                'balance' => $balances[$account->id] ?? '0.0000',
                'transactions_count' => $account->transactions_count + $account->destination_transactions_count,
            ])->values(),
            'netWorthByCurrency' => $netWorthByCurrency,
            'filters' => [
                'as_of_date' => $asOfDate,
            ],
        ]);
    }

    public function store(StoreAccountRequest $request): RedirectResponse
    {
        $this->accountService->create($request->user(), $request->validated());

        return back()->with('success', __('messages.account_created'));
    }

    public function update(UpdateAccountRequest $request, Account $account): RedirectResponse
    {
        $this->accountService->update($account, $request->validated());

        return back()->with('success', __('messages.account_updated'));
    }

    public function archive(Account $account): RedirectResponse
    {
        Gate::authorize('update', $account);
        $this->accountService->archive($account);

        return back()->with('success', __('messages.account_archived'));
    }

    public function unarchive(Account $account): RedirectResponse
    {
        Gate::authorize('update', $account);
        $this->accountService->unarchive($account);

        return back()->with('success', __('messages.account_unarchived'));
    }

    public function destroy(Account $account): RedirectResponse
    {
        Gate::authorize('delete', $account);
        $this->accountService->delete($account);

        return back()->with('success', __('messages.account_deleted'));
    }
}
