/**
 * Contextual Dark Espresso insight card showcasing a LatteSpend mascot illustration.
 */
export default function MascotCard({ image = '/images/mascots/calm-latte.jpeg', title, description, className = '' }) {
    return (
        <div
            className={`flex items-center gap-3.5 rounded border border-espresso-border bg-espresso-bg/80 p-3.5 ${className}`}
        >
            <img
                src={image}
                alt={title}
                className="h-16 w-16 shrink-0 rounded border border-espresso-border object-cover sm:h-18 sm:w-18"
                loading="lazy"
            />
            <div className="min-w-0">
                <p className="text-xs font-semibold text-espresso-text sm:text-sm">{title}</p>
                <p className="mt-1 text-xs leading-relaxed text-espresso-muted">{description}</p>
            </div>
        </div>
    );
}
