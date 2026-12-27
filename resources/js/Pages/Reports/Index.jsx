import { Head, router } from '@inertiajs/react';
import AppLayout from '../../Layouts/AppLayout';
import CashflowBarChart from '../../Components/CashflowBarChart';
import CategoryDonutChart from '../../Components/CategoryDonutChart';
import MascotCard from '../../Components/MascotCard';
import useTranslation from '../../hooks/useTranslation';
import { formatCurrency, formatMonthLong } from '../../utils/format';

export default function ReportsIndex({ summary, trend = [], categoryBreakdown = [], filters = {} }) {
    const { locale, t } = useTranslation();

    const month = filters.month || new Date().getMonth() + 1;
    const year = filters.year || new Date().getFullYear();
    const currency = filters.currency_code || 'IDR';
    const type = filters.type || 'expense';

    function updateFilter(next) {
        router.get(
            '/reports',
            { month, year, currency, type, ...next },
            { preserveState: true, replace: true },
        );
    }

    const savingsRate = Number(summary?.savings_rate ?? 0);
    const isGoodRate = savingsRate >= 20;
    const exportUrl = `/reports/export?month=${month}&year=${year}&currency=${encodeURIComponent(currency)}`;

    return (
        <AppLayout>
            <Head title={t('nav.reports')} />

            <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                <div>
                    <h1 className="text-lg font-bold text-espresso-text sm:text-xl">{t('reports.title')}</h1>
                    <p className="text-xs text-espresso-muted">{t('reports.subtitle')}</p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                    <select
                        value={month}
                        onChange={(e) => updateFilter({ month: Number(e.target.value) })}
                        className="rounded border border-espresso-border bg-espresso-surface px-3 py-2 text-xs text-espresso-text"
                    >
                        {Array.from({ length: 12 }, (_, idx) => idx + 1).map((m) => (
                            <option key={m} value={m}>
                                {formatMonthLong(m, locale)}
                            </option>
                        ))}
                    </select>
                    <input
                        type="number"
                        value={year}
                        onChange={(e) => updateFilter({ year: Number(e.target.value) || year })}
                        className="w-24 rounded border border-espresso-border bg-espresso-surface px-3 py-2 font-mono text-xs text-espresso-text"
                    />
                    <a
                        href={exportUrl}
                        className="rounded border border-espresso-accent/50 bg-espresso-surface px-3.5 py-2 text-xs font-medium text-espresso-accent transition hover:bg-espresso-elevated"
                    >
                        ↓ {t('reports.export_csv')}
                    </a>
                </div>
            </div>

            {/* Summary KPIs */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div className="rounded border border-espresso-border bg-espresso-surface p-4">
                    <span className="text-xs text-espresso-muted">{t('dashboard.income')}</span>
                    <p className="mt-1 font-mono text-xl font-bold text-espresso-success">
                        {formatCurrency(summary?.income, currency, locale)}
                    </p>
                </div>
                <div className="rounded border border-espresso-border bg-espresso-surface p-4">
                    <span className="text-xs text-espresso-muted">{t('dashboard.expense')}</span>
                    <p className="mt-1 font-mono text-xl font-bold text-espresso-danger">
                        {formatCurrency(summary?.expense, currency, locale)}
                    </p>
                </div>
                <div className="rounded border border-espresso-border bg-espresso-surface p-4">
                    <span className="text-xs text-espresso-muted">{t('dashboard.net_surplus')}</span>
                    <p className="mt-1 font-mono text-xl font-bold text-espresso-accent">
                        {formatCurrency(summary?.net, currency, locale)}
                    </p>
                </div>
            </div>

            {/* Charts */}
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                <div className="flex flex-col gap-3 rounded border border-espresso-border bg-espresso-surface p-5">
                    <div>
                        <h2 className="text-sm font-semibold text-espresso-text">{t('reports.trend_title')}</h2>
                        <p className="text-xs text-espresso-muted">{t('reports.trend_subtitle')}</p>
                    </div>
                    <CashflowBarChart
                        data={trend}
                        currencyCode={currency}
                        locale={locale}
                        incomeLabel={t('dashboard.income')}
                        expenseLabel={t('dashboard.expense')}
                    />
                </div>

                <div className="flex flex-col gap-3 rounded border border-espresso-border bg-espresso-surface p-5">
                    <div className="flex items-start justify-between gap-2">
                        <div>
                            <h2 className="text-sm font-semibold text-espresso-text">{t('reports.distribution_title')}</h2>
                            <p className="text-xs text-espresso-muted">{t('reports.distribution_subtitle')}</p>
                        </div>
                        <div className="inline-flex rounded border border-espresso-border bg-espresso-bg p-0.5 text-[11px]">
                            <button
                                type="button"
                                onClick={() => updateFilter({ type: 'expense' })}
                                className={`cursor-pointer rounded px-2 py-1 font-medium ${
                                    type === 'expense' ? 'bg-espresso-accent text-espresso-bg' : 'text-espresso-muted'
                                }`}
                            >
                                {t('dashboard.expense')}
                            </button>
                            <button
                                type="button"
                                onClick={() => updateFilter({ type: 'income' })}
                                className={`cursor-pointer rounded px-2 py-1 font-medium ${
                                    type === 'income' ? 'bg-espresso-accent text-espresso-bg' : 'text-espresso-muted'
                                }`}
                            >
                                {t('dashboard.income')}
                            </button>
                        </div>
                    </div>
                    <CategoryDonutChart
                        data={categoryBreakdown}
                        currencyCode={currency}
                        locale={locale}
                        emptyLabel={t('reports.no_data')}
                    />
                </div>
            </div>

            {/* Savings Rate + Mascot Insight */}
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <div className="flex flex-col justify-between gap-3 rounded border border-espresso-border bg-espresso-surface p-5">
                    <div>
                        <span className="text-xs font-medium text-espresso-muted">{t('reports.savings_rate_title')}</span>
                        <p className={`mt-1 font-mono text-3xl font-bold ${isGoodRate ? 'text-espresso-success' : 'text-espresso-warning'}`}>
                            {savingsRate}%
                        </p>
                        <p className="mt-1 text-xs text-espresso-muted">{t('reports.savings_rate_hint')}</p>
                    </div>
                    <div className="h-2.5 w-full overflow-hidden rounded-full bg-espresso-bg">
                        <div
                            className={`h-full rounded-full ${isGoodRate ? 'bg-espresso-success' : 'bg-espresso-warning'}`}
                            style={{ width: `${Math.max(0, Math.min(100, savingsRate))}%` }}
                        />
                    </div>
                </div>

                <MascotCard
                    image={isGoodRate ? '/images/mascots/dance-latte.jpeg' : '/images/mascots/pointed-latte.jpeg'}
                    title={t('reports.mascot_insight_title')}
                    description={t(
                        isGoodRate ? 'reports.mascot_insight_good' : 'reports.mascot_insight_low',
                        { rate: savingsRate },
                    )}
                />
            </div>

            {/* Category Table */}
            {categoryBreakdown.length > 0 && (
                <div className="overflow-hidden rounded border border-espresso-border bg-espresso-surface">
                    <div className="border-b border-espresso-border px-5 py-3.5">
                        <h2 className="text-sm font-semibold text-espresso-text">{t('reports.breakdown_table')}</h2>
                    </div>
                    <div className="overflow-x-auto">
                        <table className="w-full text-left text-xs">
                            <thead className="border-b border-espresso-border bg-espresso-bg font-mono text-[11px] text-espresso-muted">
                                <tr>
                                    <th className="px-5 py-2.5">{t('common.category')}</th>
                                    <th className="px-5 py-2.5 text-right">%</th>
                                    <th className="px-5 py-2.5 text-right">{t('common.amount')}</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-espresso-border">
                                {categoryBreakdown.map((row) => (
                                    <tr key={`${row.category_id ?? 'uncat'}-${row.name}`}>
                                        <td className="px-5 py-3 text-espresso-text">
                                            <span className="inline-flex items-center gap-2">
                                                <span
                                                    className="h-2.5 w-2.5 rounded-full"
                                                    style={{ backgroundColor: row.color }}
                                                />
                                                {row.icon ? `${row.icon} ` : ''}
                                                {row.name}
                                            </span>
                                        </td>
                                        <td className="px-5 py-3 text-right font-mono text-espresso-muted">
                                            {row.percentage}%
                                        </td>
                                        <td className="px-5 py-3 text-right font-mono font-semibold text-espresso-text">
                                            {formatCurrency(row.amount, currency, locale)}
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>
            )}
        </AppLayout>
    );
}
