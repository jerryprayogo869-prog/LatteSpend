<?php

namespace App\Http\Controllers;

use App\Http\Requests\Transaction\SplitExistingTransactionRequest;
use App\Http\Requests\Transaction\StoreSplitBillRequest;
use App\Http\Requests\Transaction\StoreTransactionRequest;
use App\Http\Requests\Transaction\StoreTransferRequest;
use App\Http\Requests\Transaction\UpdateTransactionRequest;
use App\Models\Transaction;
use App\Services\SplitBillService;
use App\Services\TransactionService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;
use Inertia\Inertia;
use Inertia\Response;

class TransactionController extends Controller
{
    public function __construct(
        private readonly TransactionService $transactionService,
        private readonly SplitBillService $splitBillService,
    ) {}

    /**
     * Display the paginated, filterable transaction ledger including itemized receipts.
     */
    public function index(Request $request): Response
    {
        $user = $request->user();

        $search = trim((string) $request->string('search'));
        $classification = (string) $request->string('classification');
        $accountFilter = (string) $request->string('account_id');
        $categoryFilter = $request->integer('category_id');
        $month = $request->integer('month');
        $year = $request->integer('year');

        $query = Transaction::query()
            ->with([
                'account:id,name,currency_code,archived_at',
                'destinationAccount:id,name,currency_code',
                'category:id,name,type,icon,color',
                'person:id,name',
                'items.category:id,name,icon,color',
                'items.allocations.person:id,name',
            ])
            ->withCount(['sourcedDebts', 'debtSettlements'])
            ->where('user_id', $user->id)
            ->orderByDesc('date')
            ->orderByDesc('id');

        if ($search !== '') {
            $query->where(function ($sub) use ($search): void {
                $sub->where('description', 'like', "%{$search}%")
                    ->orWhereHas('items', fn ($itemsQuery) => $itemsQuery->where('item_name', 'like', "%{$search}%"));
            });
        }

        if ($classification !== '' && $classification !== 'all') {
            $query->where('classification', $classification);
        }

        if ($accountFilter === 'none') {
            $query->whereNull('account_id');
        } elseif ($accountFilter !== '' && ctype_digit($accountFilter)) {
            $accountId = (int) $accountFilter;
            $query->where(function ($sub) use ($accountId): void {
                $sub->where('account_id', $accountId)
                    ->orWhere('destination_account_id', $accountId);
            });
        }

        if ($categoryFilter > 0) {
            $query->where(function ($sub) use ($categoryFilter): void {
                $sub->where('category_id', $categoryFilter)
                    ->orWhereHas('items', fn ($itemsQuery) => $itemsQuery->where('category_id', $categoryFilter));
            });
        }

        if ($month >= 1 && $month <= 12) {
            $query->whereMonth('date', $month);
        }

        if ($year >= 2000 && $year <= 2100) {
            $query->whereYear('date', $year);
        }

        $transactions = $query->paginate(15)->withQueryString()->through(function (Transaction $tx): array {
            $hasItemAllocations = $tx->items->contains(fn ($item): bool => $item->allocations->isNotEmpty());
            $isProtected = $tx->sourced_debts_count > 0
                || $tx->debt_settlements_count > 0
                || $hasItemAllocations
                || in_array($tx->classification, [Transaction::CLASSIFICATION_OPENING_BALANCE, Transaction::CLASSIFICATION_OTHER], true);

            return [
                'id' => $tx->id,
                'account_id' => $tx->account_id,
                'destination_account_id' => $tx->destination_account_id,
                'category_id' => $tx->category_id,
                'person_id' => $tx->person_id,
                'direction' => $tx->direction,
                'classification' => $tx->classification,
                'subtotal_amount' => $tx->subtotal_amount,
                'tax_amount' => $tx->tax_amount,
                'service_amount' => $tx->service_amount,
                'total_amount' => $tx->total_amount,
                'currency_code' => $tx->currency_code,
                'description' => $tx->description,
                'date' => $tx->date->toDateString(),
                'source' => $tx->source,
                'is_protected' => $isProtected,
                'can_split' => $tx->classification === Transaction::CLASSIFICATION_EXPENSE && $tx->items->isNotEmpty() && ! $isProtected,
                'account' => $tx->account ? ['id' => $tx->account->id, 'name' => $tx->account->name, 'currency_code' => $tx->account->currency_code] : null,
                'destination_account' => $tx->destinationAccount ? ['id' => $tx->destinationAccount->id, 'name' => $tx->destinationAccount->name, 'currency_code' => $tx->destinationAccount->currency_code] : null,
                'category' => $tx->category ? [
                    'id' => $tx->category->id,
                    'name' => $tx->category->name,
                    'icon' => $tx->category->icon,
                    'color' => $tx->category->color,
                ] : null,
                'person' => $tx->person ? ['id' => $tx->person->id, 'name' => $tx->person->name] : null,
                'items' => $tx->items->map(fn ($item): array => [
                    'id' => $item->id,
                    'item_name' => $item->item_name,
                    'category_id' => $item->category_id,
                    'quantity' => $item->quantity,
                    'price' => $item->price,
                    'subtotal' => $item->subtotal,
                    'category' => $item->category ? [
                        'id' => $item->category->id,
                        'name' => $item->category->name,
                        'icon' => $item->category->icon,
                    ] : null,
                    'allocations' => $item->allocations->map(fn ($alloc): array => [
                        'id' => $alloc->id,
                        'person_id' => $alloc->person_id,
                        'person_name' => $alloc->person?->name,
                        'allocated_amount' => $alloc->allocated_amount,
                    ])->values(),
                ])->values(),
            ];
        });

        return Inertia::render('Transactions/Index', [
            'transactions' => $transactions,
            'accounts' => $user->accounts()->whereNull('archived_at')->orderBy('name')->get(['id', 'name', 'type', 'currency_code']),
            'allAccounts' => $user->accounts()->orderBy('name')->get(['id', 'name', 'currency_code', 'archived_at']),
            'categories' => $user->categories()->orderBy('type')->orderBy('name')->get(['id', 'name', 'type', 'icon', 'color']),
            'people' => $user->people()->orderBy('name')->get(['id', 'name']),
            'filters' => [
                'search' => $search,
                'classification' => $classification ?: 'all',
                'account_id' => $accountFilter,
                'category_id' => $categoryFilter ?: '',
                'month' => $month ?: '',
                'year' => $year ?: '',
            ],
        ]);
    }

    public function store(StoreTransactionRequest $request): RedirectResponse
    {
        $this->transactionService->create($request->user(), $request->validated());

        return back()->with('success', __('messages.transaction_created'));
    }

    public function storeTransfer(StoreTransferRequest $request): RedirectResponse
    {
        $this->transactionService->createTransfer($request->user(), $request->validated());

        return back()->with('success', __('messages.transfer_created'));
    }

    public function storeSplitBill(StoreSplitBillRequest $request): RedirectResponse
    {
        $this->splitBillService->createSplitTransaction($request->user(), $request->validated());

        return back()->with('success', __('messages.split_bill_created'));
    }

    public function splitExisting(SplitExistingTransactionRequest $request, Transaction $transaction): RedirectResponse
    {
        $this->splitBillService->splitExistingTransaction(
            $request->user(),
            $transaction,
            $request->validated('items'),
        );

        return back()->with('success', __('messages.split_bill_created'));
    }

    public function update(UpdateTransactionRequest $request, Transaction $transaction): RedirectResponse
    {
        $this->transactionService->update($request->user(), $transaction, $request->validated());

        return back()->with('success', __('messages.transaction_updated'));
    }

    public function destroy(Transaction $transaction): RedirectResponse
    {
        Gate::authorize('delete', $transaction);
        $this->transactionService->delete($transaction);

        return back()->with('success', __('messages.transaction_deleted'));
    }
}
