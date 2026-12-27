import { router } from '@inertiajs/react';
import useTranslation from '../hooks/useTranslation';

const LOCALES = [
    { code: 'id', label: 'ID' },
    { code: 'en', label: 'EN' },
];

/**
 * Compact Dark Espresso pill toggle for switching between Indonesian and English locales.
 */
export default function LanguageToggle({ className = '' }) {
    const { locale, t } = useTranslation();

    function handleSelect(nextLocale) {
        if (nextLocale === locale) {
            return;
        }

        // Preserve component state and scroll position so active form inputs are not cleared.
        router.post(
            '/locale',
            { locale: nextLocale },
            {
                preserveScroll: true,
                preserveState: true,
            },
        );
    }

    return (
        <div
            role="group"
            aria-label={t('common.language_switcher_label')}
            className={`inline-flex items-center gap-0.5 rounded border border-espresso-border bg-espresso-bg p-0.5 ${className}`}
        >
            {LOCALES.map(({ code, label }) => {
                const isActive = locale === code;

                return (
                    <button
                        key={code}
                        type="button"
                        onClick={() => handleSelect(code)}
                        disabled={isActive}
                        aria-pressed={isActive}
                        className={`rounded px-2 py-1 font-mono text-[11px] font-semibold tracking-wider transition-colors ${
                            isActive
                                ? 'bg-espresso-accent text-espresso-bg shadow-sm'
                                : 'cursor-pointer text-espresso-muted hover:text-espresso-text'
                        }`}
                    >
                        {label}
                    </button>
                );
            })}
        </div>
    );
}
