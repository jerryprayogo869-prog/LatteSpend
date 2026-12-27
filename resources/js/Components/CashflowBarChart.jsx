import { formatCurrency, formatMonthShort, toNumeric } from '../utils/format';

/**
 * Responsive Dark Espresso grouped bar chart comparing monthly income and expenses.
 */
export default function CashflowBarChart({ data = [], currencyCode = 'IDR', locale = 'id', incomeLabel = 'Income', expenseLabel = 'Expense' }) {
    const maxValue = Math.max(
        1,
        ...data.flatMap((row) => [toNumeric(row.income), toNumeric(row.expense)]),
    );

    return (
        <div className="flex flex-col gap-3">
            <div className="flex items-center justify-end gap-4 text-[11px] text-espresso-muted">
                <span className="flex items-center gap-1.5">
                    <span className="h-2.5 w-2.5 rounded bg-espresso-success" />
                    {incomeLabel}
                </span>
                <span className="flex items-center gap-1.5">
                    <span className="h-2.5 w-2.5 rounded bg-espresso-accent" />
                    {expenseLabel}
                </span>
            </div>

            <div className="flex h-52 items-end justify-between gap-2 rounded border border-espresso-border bg-espresso-bg px-3 pt-6 pb-3 sm:gap-4 sm:px-5">
                {data.map((row) => {
                    const income = toNumeric(row.income);
                    const expense = toNumeric(row.expense);
                    const incomePct = income > 0 ? Math.max(4, Math.round((income / maxValue) * 100)) : 0;
                    const expensePct = expense > 0 ? Math.max(4, Math.round((expense / maxValue) * 100)) : 0;

                    return (
                        <div key={row.key} className="group flex h-full flex-1 flex-col items-center justify-end gap-2">
                            <div className="flex h-full w-full max-w-[44px] items-end justify-center gap-1">
                                <div
                                    title={`${incomeLabel}: ${formatCurrency(income, currencyCode, locale)}`}
                                    className="w-1/2 rounded-t bg-espresso-success/85 transition group-hover:bg-espresso-success"
                                    style={{ height: `${incomePct}%` }}
                                />
                                <div
                                    title={`${expenseLabel}: ${formatCurrency(expense, currencyCode, locale)}`}
                                    className="w-1/2 rounded-t bg-espresso-accent/85 transition group-hover:bg-espresso-accent"
                                    style={{ height: `${expensePct}%` }}
                                />
                            </div>
                            <span className="font-mono text-[10px] text-espresso-muted sm:text-[11px]">
                                {formatMonthShort(row.month, locale)}
                            </span>
                        </div>
                    );
                })}
            </div>
        </div>
    );
}
