import { usePage } from '@inertiajs/react';
import id from '../lang/id';
import en from '../lang/en';

const dictionaries = { id, en };

/**
 * Resolve a dot-separated key from a nested translation dictionary.
 */
function resolveKey(dictionary, key) {
    return key.split('.').reduce((current, segment) => {
        if (current && typeof current === 'object' && segment in current) {
            return current[segment];
        }

        return undefined;
    }, dictionary);
}

/**
 * Replace `{token}` placeholders with values from the params map.
 */
function interpolate(template, params) {
    if (!params) {
        return template;
    }

    return Object.entries(params).reduce(
        (result, [token, value]) => result.replaceAll(`{${token}}`, String(value)),
        template,
    );
}

/**
 * Provide the active Inertia locale and a translation helper with Indonesian fallback.
 */
export default function useTranslation() {
    const { locale: sharedLocale } = usePage().props;
    const locale = sharedLocale && sharedLocale in dictionaries ? sharedLocale : 'id';
    const dictionary = dictionaries[locale];

    function t(key, params = null) {
        const translated = resolveKey(dictionary, key);

        if (typeof translated === 'string') {
            return interpolate(translated, params);
        }

        // Fall back to Indonesian if a key is missing in the active dictionary.
        const fallback = resolveKey(dictionaries.id, key);

        return typeof fallback === 'string' ? interpolate(fallback, params) : key;
    }

    return { locale, t };
}
