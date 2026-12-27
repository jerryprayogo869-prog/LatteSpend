/**
 * Custom iced-coffee SVG brand mark matching the LatteSpend Dark Espresso theme.
 */
export default function BrandLogo({ className = 'h-7 w-7' }) {
    return (
        <svg className={className} viewBox="0 0 32 32" fill="none" aria-hidden="true">
            {/* Straw */}
            <path d="M19 4L16.5 11" stroke="#eab07d" strokeWidth="2.2" strokeLinecap="round" />
            {/* Cup Lid */}
            <path d="M8 11H24" stroke="#f5efe6" strokeWidth="2" strokeLinecap="round" />
            {/* Cup Body */}
            <path
                d="M9.5 11L11 26.5C11.1 27.3 11.8 28 12.6 28H19.4C20.2 28 20.9 27.3 21 26.5L22.5 11H9.5Z"
                fill="#2e2823"
                stroke="#f5efe6"
                strokeWidth="1.8"
            />
            {/* Caramel Latte Swirl */}
            <path
                d="M10.4 18.5C13 17 15.5 20 18.5 18.2C20 17.3 21.1 17.8 21.8 18.2L21 26.2C20.9 27 20.2 27.5 19.4 27.5H12.6C11.8 27.5 11.1 27 11 26.2L10.4 18.5Z"
                fill="#eab07d"
                fillOpacity="0.85"
            />
            {/* Ice Cubes */}
            <rect
                x="12.5"
                y="13"
                width="3.5"
                height="3.5"
                rx="0.8"
                transform="rotate(-10 12.5 13)"
                fill="#f5efe6"
                fillOpacity="0.7"
            />
            <rect
                x="17"
                y="13.5"
                width="3.2"
                height="3.2"
                rx="0.8"
                transform="rotate(12 17 13.5)"
                fill="#f5efe6"
                fillOpacity="0.7"
            />
        </svg>
    );
}
