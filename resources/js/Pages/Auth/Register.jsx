import { useState } from 'react';
import { Head, Link, useForm } from '@inertiajs/react';
import GuestLayout from '../../Layouts/GuestLayout';
import useTranslation from '../../hooks/useTranslation';

export default function Register() {
    const [showPassword, setShowPassword] = useState(false);
    const [showConfirmPassword, setShowConfirmPassword] = useState(false);
    const [noticeKey, setNoticeKey] = useState(null);
    const { t } = useTranslation();

    const { data, setData, post, processing, errors, reset } = useForm({
        name: '',
        email: '',
        password: '',
        password_confirmation: '',
    });

    function handleSubmit(e) {
        e.preventDefault();
        setNoticeKey(null);
        // Reset both password inputs once submission finishes to clear sensitive state.
        post('/register', {
            onFinish: () => reset('password', 'password_confirmation'),
        });
    }

    return (
        <GuestLayout
            activeTab="register"
            mascot="/images/mascots/happy-latte.jpeg"
            notice={noticeKey ? t(noticeKey) : null}
            onGoogleClick={() => setNoticeKey('auth.google_register_notice')}
        >
            <Head title={t('auth.register_page_title')} />

            <form onSubmit={handleSubmit} className="flex flex-col gap-4">
                {/* Full Name Input */}
                <div className="flex flex-col gap-1.5">
                    <label htmlFor="name" className="block text-xs font-medium text-espresso-muted">
                        {t('auth.full_name_label')}
                    </label>
                    <div className="relative">
                        <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3.5 text-espresso-muted">
                            <svg
                                className="h-4 w-4"
                                fill="none"
                                stroke="currentColor"
                                strokeWidth="1.8"
                                viewBox="0 0 24 24"
                                aria-hidden="true"
                            >
                                <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
                                <circle cx="12" cy="7" r="4" />
                            </svg>
                        </div>
                        <input
                            id="name"
                            type="text"
                            value={data.name}
                            onChange={(e) => setData('name', e.target.value)}
                            placeholder={t('auth.full_name_placeholder')}
                            className="w-full rounded border border-espresso-border bg-espresso-bg py-2.5 pr-4 pl-10 text-xs text-espresso-text placeholder:text-espresso-muted/60 focus:border-espresso-accent focus:ring-1 focus:ring-espresso-accent focus:outline-none sm:text-sm"
                            required
                            autoFocus
                        />
                    </div>
                    {errors.name && (
                        <p className="text-xs text-espresso-danger">{errors.name}</p>
                    )}
                </div>

                {/* Email Address Input */}
                <div className="flex flex-col gap-1.5">
                    <label htmlFor="email" className="block text-xs font-medium text-espresso-muted">
                        {t('auth.email_label')}
                    </label>
                    <div className="relative">
                        <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3.5 text-espresso-muted">
                            <svg
                                className="h-4 w-4"
                                fill="none"
                                stroke="currentColor"
                                strokeWidth="1.8"
                                viewBox="0 0 24 24"
                                aria-hidden="true"
                            >
                                <rect width="20" height="16" x="2" y="4" rx="2" />
                                <path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7" />
                            </svg>
                        </div>
                        <input
                            id="email"
                            type="email"
                            value={data.email}
                            onChange={(e) => setData('email', e.target.value)}
                            placeholder={t('auth.email_placeholder')}
                            className="w-full rounded border border-espresso-border bg-espresso-bg py-2.5 pr-4 pl-10 font-mono text-xs text-espresso-text placeholder:text-espresso-muted/60 focus:border-espresso-accent focus:ring-1 focus:ring-espresso-accent focus:outline-none sm:text-sm"
                            required
                        />
                    </div>
                    {errors.email && (
                        <p className="text-xs text-espresso-danger">{errors.email}</p>
                    )}
                </div>

                {/* Password Input */}
                <div className="flex flex-col gap-1.5">
                    <label
                        htmlFor="password"
                        className="block text-xs font-medium text-espresso-muted"
                    >
                        {t('auth.password_label')}
                    </label>
                    <div className="relative">
                        <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3.5 text-espresso-muted">
                            <svg
                                className="h-4 w-4"
                                fill="none"
                                stroke="currentColor"
                                strokeWidth="1.8"
                                viewBox="0 0 24 24"
                                aria-hidden="true"
                            >
                                <rect width="18" height="11" x="3" y="11" rx="2" />
                                <path d="M7 11V7a5 5 0 0 1 10 0v4" />
                            </svg>
                        </div>
                        <input
                            id="password"
                            type={showPassword ? 'text' : 'password'}
                            value={data.password}
                            onChange={(e) => setData('password', e.target.value)}
                            placeholder={t('auth.password_placeholder')}
                            className="w-full rounded border border-espresso-border bg-espresso-bg py-2.5 pr-10 pl-10 text-xs text-espresso-text placeholder:text-espresso-muted/60 focus:border-espresso-accent focus:ring-1 focus:ring-espresso-accent focus:outline-none sm:text-sm"
                            required
                        />
                        <button
                            type="button"
                            onClick={() => setShowPassword((prev) => !prev)}
                            aria-label={showPassword ? t('auth.hide_password') : t('auth.show_password')}
                            className="absolute inset-y-0 right-0 flex cursor-pointer items-center pr-3.5 text-espresso-muted transition hover:text-espresso-text"
                        >
                            {showPassword ? (
                                <svg
                                    className="h-4 w-4"
                                    fill="none"
                                    stroke="currentColor"
                                    strokeWidth="1.8"
                                    viewBox="0 0 24 24"
                                    aria-hidden="true"
                                >
                                    <path d="m3 3 18 18M10.584 10.587a2 2 0 0 0 2.828 2.83M9.363 5.365A9.466 9.466 0 0 1 12 5c7 0 10 7 10 7a13.16 13.16 0 0 1-1.674 2.613M6.228 6.228C3.89 7.822 2 12 2 12s3 7 10 7a9.74 9.74 0 0 0 5.39-1.618" />
                                </svg>
                            ) : (
                                <svg
                                    className="h-4 w-4"
                                    fill="none"
                                    stroke="currentColor"
                                    strokeWidth="1.8"
                                    viewBox="0 0 24 24"
                                    aria-hidden="true"
                                >
                                    <path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z" />
                                    <circle cx="12" cy="12" r="3" />
                                </svg>
                            )}
                        </button>
                    </div>
                    {errors.password && (
                        <p className="text-xs text-espresso-danger">{errors.password}</p>
                    )}
                </div>

                {/* Confirm Password Input */}
                <div className="flex flex-col gap-1.5">
                    <label
                        htmlFor="password_confirmation"
                        className="block text-xs font-medium text-espresso-muted"
                    >
                        {t('auth.confirm_password_label')}
                    </label>
                    <div className="relative">
                        <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3.5 text-espresso-muted">
                            <svg
                                className="h-4 w-4"
                                fill="none"
                                stroke="currentColor"
                                strokeWidth="1.8"
                                viewBox="0 0 24 24"
                                aria-hidden="true"
                            >
                                <rect width="18" height="11" x="3" y="11" rx="2" />
                                <path d="M7 11V7a5 5 0 0 1 10 0v4" />
                            </svg>
                        </div>
                        <input
                            id="password_confirmation"
                            type={showConfirmPassword ? 'text' : 'password'}
                            value={data.password_confirmation}
                            onChange={(e) => setData('password_confirmation', e.target.value)}
                            placeholder={t('auth.confirm_password_placeholder')}
                            className="w-full rounded border border-espresso-border bg-espresso-bg py-2.5 pr-10 pl-10 text-xs text-espresso-text placeholder:text-espresso-muted/60 focus:border-espresso-accent focus:ring-1 focus:ring-espresso-accent focus:outline-none sm:text-sm"
                            required
                        />
                        <button
                            type="button"
                            onClick={() => setShowConfirmPassword((prev) => !prev)}
                            aria-label={
                                showConfirmPassword
                                    ? t('auth.hide_confirm_password')
                                    : t('auth.show_confirm_password')
                            }
                            className="absolute inset-y-0 right-0 flex cursor-pointer items-center pr-3.5 text-espresso-muted transition hover:text-espresso-text"
                        >
                            {showConfirmPassword ? (
                                <svg
                                    className="h-4 w-4"
                                    fill="none"
                                    stroke="currentColor"
                                    strokeWidth="1.8"
                                    viewBox="0 0 24 24"
                                    aria-hidden="true"
                                >
                                    <path d="m3 3 18 18M10.584 10.587a2 2 0 0 0 2.828 2.83M9.363 5.365A9.466 9.466 0 0 1 12 5c7 0 10 7 10 7a13.16 13.16 0 0 1-1.674 2.613M6.228 6.228C3.89 7.822 2 12 2 12s3 7 10 7a9.74 9.74 0 0 0 5.39-1.618" />
                                </svg>
                            ) : (
                                <svg
                                    className="h-4 w-4"
                                    fill="none"
                                    stroke="currentColor"
                                    strokeWidth="1.8"
                                    viewBox="0 0 24 24"
                                    aria-hidden="true"
                                >
                                    <path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z" />
                                    <circle cx="12" cy="12" r="3" />
                                </svg>
                            )}
                        </button>
                    </div>
                </div>

                {/* Primary Caramel Peach Submit Button */}
                <button
                    type="submit"
                    disabled={processing}
                    className="group mt-2 flex w-full cursor-pointer items-center justify-center gap-2 rounded bg-espresso-accent px-6 py-3 text-sm font-bold tracking-wide text-espresso-bg shadow-espresso-glow transition hover:bg-espresso-accent-hover active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-50"
                >
                    <span>{processing ? t('auth.processing') : t('auth.register_submit')}</span>
                    <svg
                        className="h-4 w-4 transition-transform group-hover:translate-x-1"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2.2"
                        viewBox="0 0 24 24"
                        aria-hidden="true"
                    >
                        <path d="M5 12h14M12 5l7 7-7 7" />
                    </svg>
                </button>
            </form>

            {/* Bottom Switch Link */}
            <p className="pt-2 text-center text-xs text-espresso-muted">
                {t('auth.has_account')}{' '}
                <Link
                    href="/login"
                    className="font-semibold text-espresso-accent hover:underline"
                >
                    {t('auth.login_here')}
                </Link>
            </p>
        </GuestLayout>
    );
}