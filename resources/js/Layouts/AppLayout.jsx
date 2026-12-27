import { Link, usePage } from '@inertiajs/react';
import BrandLogo from '../Components/BrandLogo';
import LanguageToggle from '../Components/LanguageToggle';
import useTranslation from '../hooks/useTranslation';

const MAIN_NAV = [
    {
        href: '/dashboard',
        labelKey: 'nav.summary',
        shortKey: 'nav.summary',
        icon: (
            <svg className="h-4 w-4 shrink-0" fill="none" stroke="currentColor" strokeWidth="1.8" viewBox="0 0 24 24">
                <rect x="3" y="3" width="7" height="9" rx="1.5" />
                <rect x="14" y="3" width="7" height="5" rx="1.5" />
                <rect x="14" y="12" width="7" height="9" rx="1.5" />
                <rect x="3" y="16" width="7" height="5" rx="1.5" />
            </svg>
        ),
    },
    {
        href: '/transactions',
        labelKey: 'nav.transactions',
        shortKey: 'nav.transactions_short',
        icon: (
            <svg className="h-4 w-4 shrink-0" fill="none" stroke="currentColor" strokeWidth="1.8" viewBox="0 0 24 24">
                <path d="M7 10l5-6 5 6M17 14l-5 6-5-6" />
            </svg>
        ),
    },
    {
        href: '/budgets',
        labelKey: 'nav.budgets',
        shortKey: 'nav.budgets_short',
        icon: (
            <svg className="h-4 w-4 shrink-0" fill="none" stroke="currentColor" strokeWidth="1.8" viewBox="0 0 24 24">
                <path d="M12 2v20M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6" />
            </svg>
        ),
    },
    {
        href: '/debts',
        labelKey: 'nav.debts',
        shortKey: 'nav.debts_short',
        countKey: 'open_debts',
        icon: (
            <svg className="h-4 w-4 shrink-0" fill="none" stroke="currentColor" strokeWidth="1.8" viewBox="0 0 24 24">
                <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
                <circle cx="9" cy="7" r="4" />
                <path d="M23 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75" />
            </svg>
        ),
    },
    {
        href: '/reports',
        labelKey: 'nav.reports',
        shortKey: 'nav.reports_short',
        icon: (
            <svg className="h-4 w-4 shrink-0" fill="none" stroke="currentColor" strokeWidth="1.8" viewBox="0 0 24 24">
                <path d="M18 20V10M12 20V4M6 20v-6" />
            </svg>
        ),
    },
];

const MASTER_NAV = [
    {
        href: '/accounts',
        labelKey: 'nav.accounts',
        countKey: 'accounts',
        icon: (
            <svg className="h-4 w-4 shrink-0 text-espresso-accent" fill="none" stroke="currentColor" strokeWidth="1.8" viewBox="0 0 24 24">
                <rect x="2" y="5" width="20" height="14" rx="2" />
                <path d="M2 10h20" />
            </svg>
        ),
    },
    {
        href: '/categories',
        labelKey: 'nav.categories',
        icon: (
            <svg className="h-4 w-4 shrink-0 text-espresso-accent" fill="none" stroke="currentColor" strokeWidth="1.8" viewBox="0 0 24 24">
                <path d="M20.59 13.41 13.42 20.58a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82Z" />
                <path d="M7 7h.01" />
            </svg>
        ),
    },
    {
        href: '/templates',
        labelKey: 'nav.templates',
        countKey: 'templates',
        icon: (
            <svg className="h-4 w-4 shrink-0 text-espresso-accent" fill="none" stroke="currentColor" strokeWidth="1.8" viewBox="0 0 24 24">
                <path d="M9 5H7a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-2" />
                <rect x="9" y="3" width="6" height="4" rx="1" />
                <path d="M9 12h6M9 16h4" />
            </svg>
        ),
    },
];

/**
 * Shared Dark Espresso authenticated application shell with desktop sidebar,
 * mobile top header and bottom navigation bar, language switcher, and flash alerts.
 */
export default function AppLayout({ children }) {
    const { auth, flash, navCounts } = usePage().props;
    const { url } = usePage();
    const { t } = useTranslation();

    const pathname = url.split('?')[0];
    const isActive = (href) => pathname === href || pathname.startsWith(`${href}/`);
    const initials = (auth?.user?.name || 'LS')
        .split(' ')
        .slice(0, 2)
        .map((part) => part[0]?.toUpperCase() ?? '')
        .join('');

    return (
        <div className="flex min-h-screen bg-espresso-bg text-espresso-text antialiased selection:bg-espresso-accent selection:text-espresso-bg">
            {/* Desktop Left Sidebar */}
            <aside className="sticky top-0 hidden h-screen w-64 shrink-0 flex-col justify-between border-r border-espresso-border bg-espresso-surface p-4 md:flex">
                <div className="flex flex-col gap-5 overflow-y-auto">
                    <Link href="/dashboard" className="flex items-center gap-3 px-2 py-1.5">
                        <div className="flex h-10 w-10 items-center justify-center rounded border border-espresso-border bg-espresso-bg">
                            <BrandLogo className="h-6 w-6" />
                        </div>
                        <div>
                            <span className="block text-base leading-none font-bold tracking-tight text-espresso-text">
                                LatteSpend
                            </span>
                            <span className="mt-1 block text-[11px] font-medium text-espresso-accent">
                                {t('common.tagline')}
                            </span>
                        </div>
                    </Link>

                    <div className="flex flex-col gap-1">
                        <p className="mb-1 px-3 font-mono text-[10px] uppercase tracking-wider text-espresso-muted">
                            {t('nav.main_menu')}
                        </p>
                        {MAIN_NAV.map((item) => {
                            const active = isActive(item.href);
                            const count = item.countKey ? navCounts?.[item.countKey] : null;

                            return (
                                <Link
                                    key={item.href}
                                    href={item.href}
                                    className={`flex items-center justify-between rounded px-3 py-2.5 text-xs font-medium transition ${
                                        active
                                            ? 'bg-espresso-accent font-semibold text-espresso-bg shadow-sm'
                                            : 'text-espresso-muted hover:bg-espresso-bg/60 hover:text-espresso-text'
                                    }`}
                                >
                                    <span className="flex items-center gap-2.5">
                                        {item.icon}
                                        <span>{t(item.labelKey)}</span>
                                    </span>
                                    {count > 0 && (
                                        <span
                                            className={`rounded px-1.5 py-0.5 font-mono text-[10px] ${
                                                active
                                                    ? 'bg-espresso-bg/20 text-espresso-bg'
                                                    : 'border border-espresso-border bg-espresso-bg text-espresso-accent'
                                            }`}
                                        >
                                            {count}
                                        </span>
                                    )}
                                </Link>
                            );
                        })}
                    </div>
                </div>

                {/* Bottom Master Data & User Profile */}
                <div className="flex flex-col gap-1.5 border-t border-espresso-border pt-4">
                    <p className="mb-0.5 px-3 font-mono text-[10px] uppercase tracking-wider text-espresso-muted">
                        {t('nav.settings_menu')}
                    </p>
                    {MASTER_NAV.map((item) => {
                        const active = isActive(item.href);
                        const count = item.countKey ? navCounts?.[item.countKey] : null;

                        return (
                            <Link
                                key={item.href}
                                href={item.href}
                                className={`flex items-center justify-between rounded px-3 py-2 text-xs font-medium transition ${
                                    active
                                        ? 'border border-espresso-border bg-espresso-bg text-espresso-accent'
                                        : 'text-espresso-muted hover:bg-espresso-bg/60 hover:text-espresso-text'
                                }`}
                            >
                                <span className="flex items-center gap-2.5">
                                    {item.icon}
                                    <span>{t(item.labelKey)}</span>
                                </span>
                                {count !== null && count !== undefined && (
                                    <span className="rounded border border-espresso-border bg-espresso-bg px-1.5 py-0.5 font-mono text-[10px] text-espresso-muted">
                                        {count}
                                    </span>
                                )}
                            </Link>
                        );
                    })}

                    <div className="mt-2 flex items-center justify-between rounded border border-espresso-border bg-espresso-bg px-2.5 py-2">
                        <span className="font-mono text-[10px] uppercase tracking-wider text-espresso-muted">
                            {t('common.language_switcher_label')}
                        </span>
                        <LanguageToggle />
                    </div>

                    <div className="mt-1 flex items-center justify-between rounded border border-espresso-border bg-espresso-bg p-2.5">
                        <div className="flex min-w-0 items-center gap-2.5">
                            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-espresso-accent/40 bg-espresso-accent/20 text-xs font-bold text-espresso-accent">
                                {initials}
                            </div>
                            <div className="min-w-0">
                                <p className="truncate text-xs font-medium text-espresso-text">{auth?.user?.name}</p>
                                <p className="truncate text-[10px] text-espresso-muted">{t('common.personal_plan')}</p>
                            </div>
                        </div>
                        <Link
                            href="/logout"
                            method="post"
                            as="button"
                            title={t('common.logout')}
                            aria-label={t('common.logout')}
                            className="shrink-0 cursor-pointer rounded p-1.5 text-espresso-muted transition hover:bg-espresso-surface hover:text-espresso-danger"
                        >
                            <svg className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.8" viewBox="0 0 24 24">
                                <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9" />
                            </svg>
                        </Link>
                    </div>
                </div>
            </aside>

            {/* Right Main Column */}
            <div className="flex min-w-0 flex-1 flex-col">
                {/* Mobile Top Header */}
                <header className="sticky top-0 z-20 flex items-center justify-between border-b border-espresso-border bg-espresso-surface/95 px-4 py-3 backdrop-blur md:hidden">
                    <Link href="/dashboard" className="flex items-center gap-2">
                        <div className="flex h-8 w-8 items-center justify-center rounded border border-espresso-border bg-espresso-bg">
                            <BrandLogo className="h-5 w-5" />
                        </div>
                        <span className="text-sm font-bold text-espresso-text">LatteSpend</span>
                    </Link>

                    <div className="flex items-center gap-1.5">
                        <LanguageToggle />
                        <Link
                            href="/accounts"
                            title={t('nav.accounts')}
                            className="rounded border border-espresso-border bg-espresso-bg p-2 text-espresso-muted hover:text-espresso-accent"
                        >
                            <svg className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.8" viewBox="0 0 24 24">
                                <rect x="2" y="5" width="20" height="14" rx="2" />
                                <path d="M2 10h20" />
                            </svg>
                        </Link>
                        <Link
                            href="/templates"
                            title={t('nav.templates')}
                            className="rounded border border-espresso-border bg-espresso-bg p-2 text-espresso-muted hover:text-espresso-accent"
                        >
                            <svg className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.8" viewBox="0 0 24 24">
                                <path d="M9 5H7a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-2" />
                                <rect x="9" y="3" width="6" height="4" rx="1" />
                            </svg>
                        </Link>
                        <Link
                            href="/categories"
                            title={t('nav.categories')}
                            className="rounded border border-espresso-border bg-espresso-bg p-2 text-espresso-muted hover:text-espresso-accent"
                        >
                            <svg className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.8" viewBox="0 0 24 24">
                                <path d="M20.59 13.41 13.42 20.58a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82Z" />
                            </svg>
                        </Link>
                        <Link
                            href="/logout"
                            method="post"
                            as="button"
                            title={t('common.logout')}
                            className="cursor-pointer rounded border border-espresso-border bg-espresso-bg p-2 text-espresso-muted hover:text-espresso-danger"
                        >
                            <svg className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.8" viewBox="0 0 24 24">
                                <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9" />
                            </svg>
                        </Link>
                    </div>
                </header>

                {/* Content Area */}
                <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-6 p-4 pb-24 md:p-6 md:pb-8 lg:p-8">
                    {flash?.success && (
                        <div className="rounded border border-espresso-success/40 bg-espresso-success/10 px-4 py-3 text-xs font-medium text-espresso-success sm:text-sm">
                            {flash.success}
                        </div>
                    )}

                    {flash?.error && (
                        <div className="rounded border border-espresso-danger/40 bg-espresso-danger/10 px-4 py-3 text-xs font-medium text-espresso-danger sm:text-sm">
                            {flash.error}
                        </div>
                    )}

                    {children}
                </main>

                {/* Mobile Bottom Navigation */}
                <nav className="fixed inset-x-0 bottom-0 z-20 grid grid-cols-5 gap-1 border-t border-espresso-border bg-espresso-surface/95 px-2 py-2 backdrop-blur md:hidden">
                    {MAIN_NAV.map((item) => {
                        const active = isActive(item.href);

                        return (
                            <Link
                                key={item.href}
                                href={item.href}
                                className={`flex flex-col items-center justify-center rounded py-1 text-[10px] font-medium transition ${
                                    active
                                        ? 'bg-espresso-bg text-espresso-accent'
                                        : 'text-espresso-muted hover:text-espresso-text'
                                }`}
                            >
                                {item.icon}
                                <span className="mt-1 truncate">{t(item.shortKey)}</span>
                            </Link>
                        );
                    })}
                </nav>
            </div>
        </div>
    );
}
