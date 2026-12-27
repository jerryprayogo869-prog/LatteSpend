import { Link } from '@inertiajs/react';
import LanguageToggle from '../Components/LanguageToggle';
import useTranslation from '../hooks/useTranslation';

/**
 * Shared Dark Espresso single-column centered authentication layout with brand
 * title, language toggle, mascot illustration, Sign In / Create Account switcher, and form area.
 */
export default function GuestLayout({
    activeTab = 'login',
    mascot = '/images/mascots/note-latte.jpeg',
    notice = null,
    onGoogleClick,
    children,
}) {
    const isLogin = activeTab === 'login';
    const { t } = useTranslation();

    return (
        <div className="relative flex min-h-screen items-center justify-center overflow-x-hidden bg-espresso-bg p-4 text-espresso-text antialiased selection:bg-espresso-accent selection:text-espresso-bg sm:p-6">
            {/* Centered Single-Card Layout */}
            <main className="z-10 my-4 w-full max-w-md">
                <section className="relative flex flex-col gap-6 rounded border border-espresso-border bg-espresso-surface p-6 shadow-espresso-card sm:p-8">
                    {/* Top-Right Language Switcher */}
                    <div className="absolute top-4 right-4 sm:top-5 sm:right-5">
                        <LanguageToggle />
                    </div>

                    {/* Brand Title & Mascot Header */}
                    <div className="flex flex-col items-center gap-4 text-center">
                        <h1 className="text-2xl font-extrabold tracking-tight text-espresso-accent sm:text-3xl">
                            LatteSpend
                        </h1>
                        <img
                            src={mascot}
                            alt={t('auth.mascot_alt')}
                            className="h-28 w-28 rounded object-contain sm:h-32 sm:w-32"
                        />
                    </div>

                    {/* Segmented Toggle Tabs: Sign In vs Create Account */}
                    <div className="grid grid-cols-2 gap-1 rounded border border-espresso-border bg-espresso-bg p-1">
                        <Link
                            href="/login"
                            className={`flex items-center justify-center gap-2 whitespace-nowrap rounded px-4 py-2.5 text-xs transition-all duration-200 ${
                                isLogin
                                    ? 'bg-espresso-accent font-semibold text-espresso-bg shadow-sm'
                                    : 'font-medium text-espresso-muted hover:text-espresso-text'
                            }`}
                        >
                            <svg
                                className="h-3.5 w-3.5 shrink-0"
                                fill="none"
                                stroke="currentColor"
                                strokeWidth="2"
                                viewBox="0 0 24 24"
                                aria-hidden="true"
                            >
                                <path d="M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4M10 17l5-5-5-5M15 12H3" />
                            </svg>
                            <span>{t('auth.sign_in')}</span>
                        </Link>

                        <Link
                            href="/register"
                            className={`flex items-center justify-center gap-2 whitespace-nowrap rounded px-4 py-2.5 text-xs transition-all duration-200 ${
                                !isLogin
                                    ? 'bg-espresso-accent font-semibold text-espresso-bg shadow-sm'
                                    : 'font-medium text-espresso-muted hover:text-espresso-text'
                            }`}
                        >
                            <svg
                                className="h-3.5 w-3.5 shrink-0"
                                fill="none"
                                stroke="currentColor"
                                strokeWidth="2"
                                viewBox="0 0 24 24"
                                aria-hidden="true"
                            >
                                <path d="M16 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2M20 8v6M23 11h-6" />
                                <circle cx="8.5" cy="7" r="4" />
                            </svg>
                            <span>{t('auth.create_account')}</span>
                        </Link>
                    </div>

                    {/* Optional Placeholder Notice Banner */}
                    {notice && (
                        <div className="rounded border border-espresso-accent/40 bg-espresso-bg px-3.5 py-2.5 text-xs text-espresso-accent">
                            {notice}
                        </div>
                    )}

                    {/* Continue With Google (Outline Button) */}
                    <button
                        type="button"
                        onClick={onGoogleClick}
                        className="group flex w-full cursor-pointer items-center justify-center gap-3 rounded border border-espresso-border bg-espresso-elevated/70 px-4 py-2.5 text-xs font-medium text-espresso-text shadow-sm transition hover:border-espresso-accent/60 hover:bg-espresso-elevated sm:text-sm"
                    >
                        <svg className="h-4 w-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                            <path
                                fill="#EA4335"
                                d="M12 5c1.6 0 3 .6 4.1 1.7l3.1-3.1C17.3 1.8 14.8 1 12 1 7.5 1 3.7 3.6 1.9 7.3l3.7 2.9C6.5 7.3 9 5 12 5z"
                            />
                            <path
                                fill="#4285F4"
                                d="M23.5 12.3c0-.8-.1-1.7-.2-2.3H12v4.5h6.5c-.3 1.5-1.1 2.8-2.4 3.7l3.7 2.9c2.2-2 3.7-5 3.7-8.8z"
                            />
                            <path
                                fill="#FBBC05"
                                d="M5.6 14.8c-.2-.7-.4-1.5-.4-2.3s.2-1.6.4-2.3L1.9 7.3C.7 9.7 0 10.8 0 12s.7 2.3 1.9 4.7l3.7-2.9z"
                            />
                            <path
                                fill="#34A853"
                                d="M12 23c3.2 0 6-1.1 8-3l-3.7-2.9c-1.1.7-2.5 1.2-4.3 1.2-3 0-5.5-2.3-6.4-5.2L1.9 16c1.8 3.7 5.6 7 10.1 7z"
                            />
                        </svg>
                        <span className="transition group-hover:text-espresso-accent">
                            {t('auth.continue_with_google')}
                        </span>
                    </button>

                    {/* Centered Divider */}
                    <div className="flex items-center gap-3">
                        <div className="h-px flex-1 bg-espresso-border" />
                        <span className="shrink-0 font-mono text-[11px] uppercase tracking-wider text-espresso-muted">
                            {t('auth.or_with_email')}
                        </span>
                        <div className="h-px flex-1 bg-espresso-border" />
                    </div>

                    {children}
                </section>
            </main>
        </div>
    );
}