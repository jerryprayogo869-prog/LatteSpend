import { useState } from 'react';
import { Head, Link, router } from '@inertiajs/react';
import AppLayout from '../Layouts/AppLayout';
import MascotCard from '../Components/MascotCard';
import ReceiptOcrModal from '../Components/ReceiptOcrModal';
import TransactionFormModal from '../Components/TransactionFormModal';
import useTranslation from '../hooks/useTranslation';
import { formatCurrency, formatDate, formatMonthLong, toNumeric } from '../utils/format';

export default function Dashboard({
    period,
    accounts = [],
    netWorthByCurrency = {},
    summary,
    budgets = [],
    debtSummary,
    recentTransactions = [],
    templates = [],
    categories = [],
    people = [],
}) {
    const { locale, t } = useTranslation();
    const [ocrOpen, setOcrOpen] = useState(false);
    const [txModalOpen, setTxModalOpen] = useState(false);

    const currency = period?.currency_code || 'IDR';
    const periodLabel = `${formatMonthLong(period?.month || 1, locale)} ${period?.year || ''}`;
    const netWorthEntries = Object.entries(netWorthByCurrency);
    const primaryNetWorth = netWorthByCurrency[currency] ?? '0';

    const totalBudgetLimit = budgets.reduce((sum, b) => sum + toNumeric(b.limit), 0);
    const totalBudgetSpent = budgets.reduce((sum, b) => sum + toNumeric(b.spent), 0);
    const totalBudgetPct = totalBudgetLimit > 0 ? Math.min(100, Math.round((totalBudgetSpent / totalBudgetLimit) * 100)) : 0;

    const netCashflow = toNumeric(summary?.net);
    const isSurplus = netCashflow >= 0;

    function handleQuickAdd(templateId) {
        router.post(`/templates/${templateId}/execute`, {}, { preserveScroll: true });
    }

    return (
        <AppLayout>
            <Head title={t('nav.summary')} />

            {/* Header Bar */}
            <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                <div>
                    <h1 className="text-lg font-bold text-espresso-text sm:text-xl">{t('dashboard.title')}</h1>
                    <p className="text-xs text-espresso-muted">
                        {t('dashboard.subtitle', { period: periodLabel })}
                    </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                    <button
                        type="button"
                        onClick={() => setOcrOpen(true)}
                        className="flex cursor-pointer items-center gap-1.5 rounded border border-espresso-border bg-espresso-surface px-3 py-2 text-xs font-medium text-espresso-text transition hover:border-espresso-accent/60 hover:bg-espresso-elevated"
                    >
                        <svg className="h-4 w-4 text-espresso-accent" fill="none" stroke="currentColor" strokeWidth="1.8" viewBox="0 0 24 24">
                            <path d="M4 7V4h3M20 7V4h-3M4 17v3h3M20 17v3h-3M7 12h10" />
                        </svg>
                        <span>{t('dashboard.scan_ocr')}</span>
                    </button>
                    <button
                        type="button"
                        onClick={() => setTxModalOpen(true)}
                        className="cursor-pointer rounded bg-espresso-accent px-3.5 py-2 text-xs font-semibold text-espresso-bg shadow-espresso-glow transition hover:bg-espresso-accent-hover"
                    >
                        {t('dashboard.add_transaction')}
                    </button>
                </div>
            </div>

            {/* Top KPI Cards */}
            <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                {/* Net Worth / Derived Balances */}
                <div className="flex flex-col justify-between rounded border border-espresso-border bg-espresso-surface p-5">
                    <div className="flex items-center justify-between">
                        <span className="text-xs font-medium text-espresso-muted">{t('dashboard.total_balance')}</span>
                        <span className="rounded bg-espresso-bg px-2 py-0.5 font-mono text-[10px] text-espresso-accent">
                            {currency}
                        </span>
                    </div>
                    <div className="my-3">
                        <p className="font-mono text-2xl font-bold tracking-tight text-espresso-text">
                            {formatCurrency(primaryNetWorth, currency, locale)}
                        </p>
                        <p className="mt-1 text-[11px] text-espresso-muted">{t('dashboard.derived_note')}</p>
                        {netWorthEntries.length > 1 && (
                            <div className="mt-1 flex flex-wrap gap-1.5">
                                {netWorthEntries
                                    .filter(([code]) => code !== currency)
                                    .map(([code, total]) => (
                                        <span key={code} className="font-mono text-[11px] text-espresso-accent">
                                            {formatCurrency(total, code, locale)}
                                        </span>
                                    ))}
                            </div>
                        )}
                    </div>
                    <div className="flex flex-wrap gap-1.5 border-t border-espresso-border pt-2.5">
                        {accounts.length === 0 ? (
                            <span className="text-[11px] text-espresso-muted">{t('dashboard.no_accounts')}</span>
                        ) : (
                            accounts.map((account) => (
                                <span
                                    key={account.id}
                                    className="rounded border border-espresso-border bg-espresso-bg px-2 py-0.5 font-mono text-[10px] text-espresso-muted"
                                >
                                    {account.name}: {formatCurrency(account.balance, account.currency_code, locale)}
                                </span>
                            ))
                        )}
                    </div>
                </div>

                {/* Monthly Cashflow */}
                <div className="flex flex-col justify-between rounded border border-espresso-border bg-espresso-surface p-5">
                    <span className="text-xs font-medium text-espresso-muted">{t('dashboard.cashflow_month')}</span>
                    <div className="my-3 flex flex-col gap-2.5">
                        <div className="flex items-center justify-between">
                            <span className="flex items-center gap-1.5 text-xs text-espresso-muted">
                                <span className="h-2 w-2 rounded-full bg-espresso-success" />
                                {t('dashboard.income')}
                            </span>
                            <span className="font-mono text-sm font-semibold text-espresso-success">
                                + {formatCurrency(summary?.income, currency, locale)}
                            </span>
                        </div>
                        <div className="flex items-center justify-between">
                            <span className="flex items-center gap-1.5 text-xs text-espresso-muted">
                                <span className="h-2 w-2 rounded-full bg-espresso-danger" />
                                {t('dashboard.expense')}
                            </span>
                            <span className="font-mono text-sm font-semibold text-espresso-danger">
                                - {formatCurrency(summary?.expense, currency, locale)}
                            </span>
                        </div>
                    </div>
                    <div className="flex items-center justify-between border-t border-espresso-border pt-2.5 text-xs">
                        <span className="text-espresso-muted">{t('dashboard.net_surplus')}</span>
                        <span className={`font-mono font-semibold ${isSurplus ? 'text-espresso-accent' : 'text-espresso-danger'}`}>
                            {formatCurrency(summary?.net, currency, locale)}
                        </span>
                    </div>
                </div>

                {/* Active Debts & Split Bill */}
                <div className="flex flex-col justify-between rounded border border-espresso-border bg-espresso-surface p-5">
                    <span className="text-xs font-medium text-espresso-muted">{t('dashboard.active_debts')}</span>
                    <div className="my-3 flex flex-col gap-2.5">
                        <div className="flex items-center justify-between">
                            <span className="text-xs text-espresso-muted">{t('dashboard.receivables_label')}</span>
                            <span className="font-mono text-sm font-semibold text-espresso-accent">
                                {formatCurrency(debtSummary?.receivables, currency, locale)}
                            </span>
                        </div>
                        <div className="flex items-center justify-between">
                            <span className="text-xs text-espresso-muted">{t('dashboard.payables_label')}</span>
                            <span className="font-mono text-sm font-semibold text-espresso-warning">
                                {formatCurrency(debtSummary?.payables, currency, locale)}
                            </span>
                        </div>
                    </div>
                    <Link
                        href="/debts"
                        className="w-full rounded border border-espresso-border bg-espresso-bg py-1.5 text-center text-[11px] font-medium text-espresso-text transition hover:border-espresso-accent/60 hover:text-espresso-accent"
                    >
                        {t('dashboard.manage_debts')}
                    </Link>
                </div>
            </div>

            {/* Quick Add 1-Tap Strip */}
            <div className="rounded border border-espresso-border bg-espresso-surface p-4 sm:p-5">
                <div className="mb-3 flex items-center justify-between">
                    <h2 className="text-sm font-semibold text-espresso-text">{t('dashboard.quick_add_title')}</h2>
                    <Link href="/templates" className="text-xs font-medium text-espresso-accent hover:underline">
                        {t('dashboard.quick_add_manage')}
                    </Link>
                </div>
                {templates.length === 0 ? (
                    <p className="text-xs text-espresso-muted">{t('dashboard.quick_add_empty')}</p>
                ) : (
                    <div className="flex flex-wrap gap-2.5">
                        {templates.map((tpl) => (
                            <button
                                key={tpl.id}
                                type="button"
                                onClick={() => handleQuickAdd(tpl.id)}
                                className="flex cursor-pointer items-center gap-2.5 rounded border border-espresso-border bg-espresso-bg px-3.5 py-2 text-left text-xs transition hover:border-espresso-accent/70 hover:bg-espresso-elevated"
                            >
                                <span className="text-base">{tpl.icon || '⚡'}</span>
                                <div>
                                    <span className="block font-semibold text-espresso-text">{tpl.name}</span>
                                    <span className="font-mono text-[10px] text-espresso-accent">
                                        {formatCurrency(tpl.amount, tpl.currency_code, locale)}
                                    </span>
                                </div>
                            </button>
                        ))}
                    </div>
                )}
            </div>

            {/* Budget Progress + Mascot Insights */}
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
                <div className="flex flex-col gap-4 rounded border border-espresso-border bg-espresso-surface p-5 lg:col-span-2">
                    <div className="flex items-center justify-between">
                        <div>
                            <h2 className="text-sm font-semibold text-espresso-text">{t('dashboard.budget_progress')}</h2>
                            <p className="text-xs text-espresso-muted">
                                {t('dashboard.budget_used_of', {
                                    spent: formatCurrency(totalBudgetSpent, currency, locale),
                                    limit: formatCurrency(totalBudgetLimit, currency, locale),
                                })}
                            </p>
                        </div>
                        <Link href="/budgets" className="text-xs font-medium text-espresso-accent hover:underline">
                            {t('dashboard.budget_detail')}
                        </Link>
                    </div>

                    {budgets.length === 0 ? (
                        <p className="rounded border border-espresso-border bg-espresso-bg p-4 text-xs text-espresso-muted">
                            {t('dashboard.budget_empty')}
                        </p>
                    ) : (
                        <>
                            <div>
                                <div className="mb-1.5 flex justify-between text-xs">
                                    <span className="text-espresso-muted">{t('dashboard.budget_total_util')}</span>
                                    <span className="font-mono font-semibold text-espresso-accent">{totalBudgetPct}%</span>
                                </div>
                                <div className="h-3 w-full overflow-hidden rounded-full border border-espresso-border bg-espresso-bg">
                                    <div
                                        className={`h-full rounded-full transition-all ${
                                            totalBudgetPct >= 100
                                                ? 'bg-espresso-danger'
                                                : totalBudgetPct >= 80
                                                  ? 'bg-espresso-warning'
                                                  : 'bg-espresso-accent'
                                        }`}
                                        style={{ width: `${totalBudgetPct}%` }}
                                    />
                                </div>
                            </div>

                            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                                {budgets.slice(0, 3).map((budget) => {
                                    const pct = Math.min(100, Math.round(budget.usage_percent));
                                    const barClass =
                                        budget.status === 'overbudget'
                                            ? 'bg-espresso-danger'
                                            : budget.status === 'warning'
                                              ? 'bg-espresso-warning'
                                              : 'bg-espresso-accent';

                                    return (
                                        <div key={budget.id} className="rounded border border-espresso-border bg-espresso-bg p-3">
                                            <div className="mb-1 flex justify-between gap-2 text-xs">
                                                <span className="truncate font-medium text-espresso-text">
                                                    {budget.category?.icon ? `${budget.category.icon} ` : ''}
                                                    {budget.category?.name}
                                                </span>
                                                <span className="font-mono text-espresso-muted">{pct}%</span>
                                            </div>
                                            <div className="mb-1.5 h-1.5 w-full overflow-hidden rounded-full bg-espresso-surface">
                                                <div className={`h-full rounded-full ${barClass}`} style={{ width: `${pct}%` }} />
                                            </div>
                                            <p className="font-mono text-[10px] text-espresso-muted">
                                                {t('dashboard.budget_remaining', {
                                                    amount: formatCurrency(budget.remaining, currency, locale),
                                                })}
                                            </p>
                                        </div>
                                    );
                                })}
                            </div>
                        </>
                    )}
                </div>

                <div className="flex flex-col gap-3">
                    <MascotCard
                        image={isSurplus ? '/images/mascots/yes-latte.jpeg' : '/images/mascots/angry-latte.jpeg'}
                        title={isSurplus ? t('dashboard.mascot_saving_title') : t('dashboard.mascot_warning_title')}
                        description={t(
                            isSurplus ? 'dashboard.mascot_saving_desc' : 'dashboard.mascot_warning_desc',
                            { amount: formatCurrency(Math.abs(netCashflow), currency, locale) },
                        )}
                    />
                    <MascotCard
                        image="/images/mascots/calm-latte.jpeg"
                        title={t('dashboard.total_balance')}
                        description={
                            summary?.expense_change_percent !== null && summary?.expense_change_percent !== undefined
                                ? t('dashboard.vs_last_month', {
                                      percent: `${summary.expense_change_percent > 0 ? '+' : ''}${summary.expense_change_percent}`,
                                  })
                                : t('dashboard.derived_note')
                        }
                    />
                </div>
            </div>

            {/* Latest 5 Transactions */}
            <div className="rounded border border-espresso-border bg-espresso-surface p-5">
                <div className="mb-4 flex items-center justify-between">
                    <h2 className="text-sm font-semibold text-espresso-text">{t('dashboard.recent_title')}</h2>
                    <Link href="/transactions" className="text-xs font-medium text-espresso-accent hover:underline">
                        {t('dashboard.view_all')}
                    </Link>
                </div>

                {recentTransactions.length === 0 ? (
                    <p className="py-4 text-center text-xs text-espresso-muted">{t('common.empty')}</p>
                ) : (
                    <div className="divide-y divide-espresso-border">
                        {recentTransactions.map((tx) => {
                            const isInflow = tx.direction === 'inflow';
                            const isTransfer = tx.classification === 'transfer';

                            return (
                                <div key={tx.id} className="flex items-center justify-between gap-3 py-3">
                                    <div className="flex min-w-0 items-center gap-3">
                                        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded border border-espresso-border bg-espresso-bg text-sm text-espresso-accent">
                                            {tx.category?.icon || (isTransfer ? '⇄' : isInflow ? '↓' : '☕')}
                                        </div>
                                        <div className="min-w-0">
                                            <div className="flex items-center gap-2">
                                                <p className="truncate text-xs font-medium text-espresso-text sm:text-sm">
                                                    {tx.description || tx.category?.name || t(`transactions.classifications.${tx.classification}`)}
                                                </p>
                                                {tx.source?.includes('ocr') && (
                                                    <span className="shrink-0 rounded border border-espresso-accent/30 bg-espresso-accent/15 px-1.5 py-0.5 font-mono text-[10px] text-espresso-accent">
                                                        {t('transactions.ocr_badge')}
                                                    </span>
                                                )}
                                            </div>
                                            <p className="truncate text-[11px] text-espresso-muted">
                                                {formatDate(tx.date, locale)} •{' '}
                                                {isTransfer
                                                    ? `${tx.account?.name ?? '-'} → ${tx.destination_account?.name ?? '-'}`
                                                    : tx.account?.name || t('common.no_account_badge')}
                                                {tx.items_count > 0
                                                    ? ` • ${t('dashboard.items_count', { count: tx.items_count })}`
                                                    : ''}
                                            </p>
                                        </div>
                                    </div>
                                    <span
                                        className={`shrink-0 font-mono text-xs font-semibold sm:text-sm ${
                                            isTransfer
                                                ? 'text-espresso-muted'
                                                : isInflow
                                                  ? 'text-espresso-success'
                                                  : 'text-espresso-text'
                                        }`}
                                    >
                                        {isTransfer ? '' : isInflow ? '+ ' : '- '}
                                        {formatCurrency(tx.total_amount, tx.currency_code, locale)}
                                    </span>
                                </div>
                            );
                        })}
                    </div>
                )}
            </div>

            <ReceiptOcrModal
                open={ocrOpen}
                onClose={() => setOcrOpen(false)}
                accounts={accounts}
                categories={categories}
                people={people}
            />

            <TransactionFormModal
                open={txModalOpen}
                onClose={() => setTxModalOpen(false)}
                accounts={accounts}
                categories={categories}
            />
        </AppLayout>
    );
}
