const isObject = v => v !== null && typeof v === 'object' && !Array.isArray(v);

/**
 * Lay a sparse translation over source data without touching anything else.
 * The translation mirrors the source; array entries are addressed by `_id` or by index.
 */
export function overlay(source, translation) {
    if (translation === undefined || translation === null) return source;
    if (Array.isArray(source)) {
        if (!isObject(translation)) return source;
        return source.map((entry, i) => overlay(entry, translation[entry?._id] ?? translation[i]));
    }
    if (isObject(source)) {
        if (!isObject(translation)) return source;
        const out = { ...source };
        for (const [key, value] of Object.entries(translation)) if (key in out) out[key] = overlay(out[key], value);
        return out;
    }
    return typeof translation === 'string' && typeof source === 'string' ? translation : source;
}
