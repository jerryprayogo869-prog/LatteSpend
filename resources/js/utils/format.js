/**
 * Parse a decimal string or number into a finite JavaScript number.
 */
export function toNumeric(value) {
    const parsed = Number.parseFloat(value);

    return Number.isFinite(parsed) ? parsed : 0;
}

/**
 * Format a monetary value using the user's active locale and currency code.
 */
export function formatCurrency(amount, currencyCode = 'IDR', locale = 'id') {
    const numeric = toNumeric(amount);
    const currency = (currencyCode || 'IDR').toUpperCase();
    const intlLocale = locale === 'en' ? 'en-US' : 'id-ID';
    const hasFraction = Math.abs(numeric % 1) > 0.0001;

    try {
        return new Intl.NumberFormat(intlLocale, {
            style: 'currency',
            currency,
            minimumFractionDigits: currency === 'IDR' && !hasFraction ? 0 : 2,
            maximumFractionDigits: 2,
        }).format(numeric);
    } catch {
        return `${currency} ${numeric.toLocaleString(intlLocale)}`;
    }
}

/**
 * Format an ISO date string (YYYY-MM-DD) for display in the active locale.
 */
export function formatDate(dateString, locale = 'id') {
    if (!dateString) {
        return '-';
    }

    const parsed = new Date(`${dateString}T00:00:00`);

    if (Number.isNaN(parsed.getTime())) {
        return dateString;
    }

    return parsed.toLocaleDateString(locale === 'en' ? 'en-US' : 'id-ID', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
    });
}

/**
 * Return localized short month label for chart axes and selectors.
 */
export function formatMonthShort(month, locale = 'id') {
    const date = new Date(2026, Math.max(0, month - 1), 1);

    return date.toLocaleDateString(locale === 'en' ? 'en-US' : 'id-ID', {
        month: 'short',
    });
}

/**
 * Return localized full month label for period selectors.
 */
export function formatMonthLong(month, locale = 'id') {
    const date = new Date(2026, Math.max(0, month - 1), 1);

    return date.toLocaleDateString(locale === 'en' ? 'en-US' : 'id-ID', {
        month: 'long',
    });
}

/**
 * Return today's date in YYYY-MM-DD format using local browser time.
 */
export function todayIso() {
    const now = new Date();
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, '0');
    const day = String(now.getDate()).padStart(2, '0');

    return `${year}-${month}-${day}`;
}

/**
 * Round a number safely to 2 decimal places for live UI previews.
 */
export function round2(value) {
    return Math.round((toNumeric(value) + Number.EPSILON) * 100) / 100;
}
