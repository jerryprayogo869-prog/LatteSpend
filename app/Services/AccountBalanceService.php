<?php

namespace App\Services;

use App\Models\Account;
use App\Models\Transaction;
use App\Models\User;
use Illuminate\Support\Facades\DB;

/**
 * Computes derived account balances and net worth directly from transactions.
 *
 * Balances are never persisted on the accounts table; every calculation uses
 * grouped SQL aggregation to prevent N+1 queries on multi-account views.
 */
class AccountBalanceService
{
    private const SCALE = 4;

    /**
     * Calculate derived balances for all matching accounts owned by a user.
     *
     * @return array<int, string> Map of account_id => decimal balance string (scale 4)
     */
    public function balancesForUser(User $user, ?string $asOfDate = null, bool $includeArchived = false): array
    {
        $accountsQuery = $user->accounts()->select(['id']);

        if (! $includeArchived) {
            $accountsQuery->whereNull('archived_at');
        }

        /** @var array<int, int> $accountIds */
        $accountIds = $accountsQuery->pluck('id')->all();

        if ($accountIds === []) {
            return [];
        }

        return $this->aggregateBalancesForIds($user->id, $accountIds, $asOfDate);
    }

    /**
     * Calculate the derived balance for a single account.
     */
    public function balanceForAccount(Account $account, ?string $asOfDate = null): string
    {
        $balances = $this->aggregateBalancesForIds($account->user_id, [$account->id], $asOfDate);

        return $balances[$account->id] ?? '0.0000';
    }

    /**
     * Calculate net worth totals grouped by currency code.
     *
     * Internal transfers between included accounts net to zero automatically.
     *
     * @return array<string, string> Map of currency_code => total balance string (scale 4)
     */
    public function netWorthByCurrency(User $user, ?string $asOfDate = null, bool $includeArchived = false): array
    {
        $accountsQuery = $user->accounts()->select(['id', 'currency_code']);

        if (! $includeArchived) {
            $accountsQuery->whereNull('archived_at');
        }

        $accounts = $accountsQuery->get();

        if ($accounts->isEmpty()) {
            return [];
        }

        $balances = $this->aggregateBalancesForIds(
            $user->id,
            $accounts->pluck('id')->all(),
            $asOfDate,
        );

        $totals = [];

        foreach ($accounts as $account) {
            $currency = strtoupper($account->currency_code);
            $balance = $balances[$account->id] ?? '0.0000';
            $totals[$currency] = bcadd($totals[$currency] ?? '0.0000', $balance, self::SCALE);
        }

        ksort($totals);

        return $totals;
    }

    /**
     * Aggregate source-side movements and incoming transfers in two SQL queries.
     *
     * @param  array<int, int>  $accountIds
     * @return array<int, string>
     */
    private function aggregateBalancesForIds(int $userId, array $accountIds, ?string $asOfDate): array
    {
        $balances = [];

        foreach ($accountIds as $accountId) {
            $balances[(int) $accountId] = '0.0000';
        }

        // Source-side impact: inflows add; outflows and outgoing transfers subtract.
        $sourceQuery = Transaction::query()
            ->select([
                'account_id',
                DB::raw(
                    'SUM(CASE '
                    ."WHEN direction = '".Transaction::DIRECTION_INFLOW."' THEN total_amount "
                    ."WHEN direction IN ('".Transaction::DIRECTION_OUTFLOW."', '".Transaction::DIRECTION_INTERNAL_TRANSFER."') THEN -total_amount "
                    .'ELSE 0 END) as net_amount'
                ),
            ])
            ->where('user_id', $userId)
            ->whereIn('account_id', $accountIds)
            ->groupBy('account_id');

        if ($asOfDate !== null) {
            $sourceQuery->whereDate('date', '<=', $asOfDate);
        }

        foreach ($sourceQuery->get() as $row) {
            $id = (int) $row->account_id;
            $balances[$id] = bcadd($balances[$id] ?? '0.0000', (string) ($row->net_amount ?? '0'), self::SCALE);
        }

        // Destination-side impact: incoming internal transfers add to the destination account.
        $incomingQuery = Transaction::query()
            ->select([
                'destination_account_id',
                DB::raw('SUM(total_amount) as incoming_amount'),
            ])
            ->where('user_id', $userId)
            ->where('direction', Transaction::DIRECTION_INTERNAL_TRANSFER)
            ->whereIn('destination_account_id', $accountIds)
            ->groupBy('destination_account_id');

        if ($asOfDate !== null) {
            $incomingQuery->whereDate('date', '<=', $asOfDate);
        }

        foreach ($incomingQuery->get() as $row) {
            $id = (int) $row->destination_account_id;
            $balances[$id] = bcadd($balances[$id] ?? '0.0000', (string) ($row->incoming_amount ?? '0'), self::SCALE);
        }

        return $balances;
    }
}
