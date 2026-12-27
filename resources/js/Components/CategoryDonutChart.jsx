import { formatCurrency } from '../utils/format';

/**
 * Responsive SVG donut chart displaying category distribution percentages and legend.
 */
export default function CategoryDonutChart({ data = [], currencyCode = 'IDR', locale = 'id', emptyLabel = 'No data' }) {
    if (data.length === 0) {
        return (
            <div className="flex h-44 items-center justify-center rounded border border-espresso-border bg-espresso-bg px-4 text-xs text-espresso-muted">
                {emptyLabel}
            </div>
        );
    }

    const radius = 14;
    const circumference = 2 * Math.PI * radius;
    let cumulativePercent = 0;

    const slices = data.map((row) => {
        const dashLength = (row.percentage / 100) * circumference;
        const dashOffset = -((cumulativePercent / 100) * circumference);
        cumulativePercent += row.percentage;

        return {
            ...row,
            dashArray: `${dashLength} ${circumference}`,
            dashOffset,
        };
    });

    return (
        <div className="flex flex-col items-center gap-5 rounded border border-espresso-border bg-espresso-bg p-4 sm:flex-row">
            <svg className="h-36 w-36 shrink-0 -rotate-90" viewBox="0 0 36 36" aria-hidden="true">
                <circle cx="18" cy="18" r={radius} fill="none" stroke="#25201c" strokeWidth="4.8" />
                {slices.map((slice) => (
                    <circle
                        key={`${slice.category_id ?? 'uncat'}-${slice.name}`}
                        cx="18"
                        cy="18"
                        r={radius}
                        fill="none"
                        stroke={slice.color}
                        strokeWidth="4.8"
                        strokeDasharray={slice.dashArray}
                        strokeDashoffset={slice.dashOffset}
                    />
                ))}
            </svg>

            <div className="flex w-full flex-col gap-2 text-xs">
                {data.map((row) => (
                    <div key={`${row.category_id ?? 'uncat'}-${row.name}`} className="flex items-center justify-between gap-3">
                        <div className="flex min-w-0 items-center gap-2">
                            <span
                                className="h-2.5 w-2.5 shrink-0 rounded-full"
                                style={{ backgroundColor: row.color }}
                            />
                            <span className="truncate text-espresso-text">
                                {row.icon ? `${row.icon} ` : ''}
                                {row.name}
                            </span>
                        </div>
                        <div className="flex shrink-0 items-center gap-2 font-mono">
                            <span className="text-[11px] text-espresso-muted">{row.percentage}%</span>
                            <span className="text-espresso-text">{formatCurrency(row.amount, currencyCode, locale)}</span>
                        </div>
                    </div>
                ))}
            </div>
        </div>
    );
}
