import { useEffect } from 'react';

/**
 * Accessible Dark Espresso modal dialog with backdrop and Escape-key dismissal.
 */
export default function Modal({ open, onClose, title, subtitle = null, maxWidth = 'max-w-lg', children }) {
    useEffect(() => {
        if (!open) {
            return undefined;
        }

        function handleKeyDown(event) {
            if (event.key === 'Escape') {
                onClose?.();
            }
        }

        document.addEventListener('keydown', handleKeyDown);
        document.body.style.overflow = 'hidden';

        return () => {
            document.removeEventListener('keydown', handleKeyDown);
            document.body.style.overflow = '';
        };
    }, [open, onClose]);

    if (!open) {
        return null;
    }

    return (
        <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-3 backdrop-blur-sm sm:p-5"
            role="dialog"
            aria-modal="true"
            aria-label={title}
            onMouseDown={(event) => {
                if (event.target === event.currentTarget) {
                    onClose?.();
                }
            }}
        >
            <div
                className={`flex max-h-[92vh] w-full flex-col overflow-hidden rounded border border-espresso-border bg-espresso-surface shadow-espresso-card ${maxWidth}`}
            >
                <div className="flex items-start justify-between gap-3 border-b border-espresso-border bg-espresso-bg/60 px-5 py-4">
                    <div className="min-w-0">
                        <h3 className="text-sm font-semibold text-espresso-text sm:text-base">{title}</h3>
                        {subtitle && <p className="mt-0.5 text-xs text-espresso-muted">{subtitle}</p>}
                    </div>
                    <button
                        type="button"
                        onClick={onClose}
                        aria-label="Close"
                        className="shrink-0 cursor-pointer rounded p-1.5 text-espresso-muted transition hover:bg-espresso-elevated hover:text-espresso-text"
                    >
                        <svg className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                            <path d="M18 6 6 18M6 6l12 12" />
                        </svg>
                    </button>
                </div>

                <div className="overflow-y-auto p-5">{children}</div>
            </div>
        </div>
    );
}
