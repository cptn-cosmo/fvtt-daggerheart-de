// Text helpers shared by the build and the checks.
const BLOCK = /(<\/?(?:p|h[1-6]|ul|ol|li|table|thead|tbody|tr|td|th|section|div|blockquote|hr|br|figure|aside|header|footer)\b[^>]*>)/i;
export const hasText = s => /\p{L}{2}/u.test(s.replace(/<[^>]*>/g, '').replace(/&[a-z]+;/g, ''));

/** Long journal pages are translated block by block so that a system update only invalidates what changed. */
export function mapBlocks(html, t) {
    return html.split(BLOCK).map((part, i) => {
        if (i % 2 || !hasText(part)) return part;
        const [, lead, body, trail] = part.match(/^(\s*)([\s\S]*?)(\s*)$/);
        const de = t(body);
        return de === undefined ? part : lead + de + trail;
    }).join('');
}

const count = (s, re) => {
    const m = {};
    for (const x of s.match(re) ?? []) m[x] = (m[x] ?? 0) + 1;
    return m;
};
const diff = (a, b) => [...new Set([...Object.keys(a), ...Object.keys(b)])].filter(k => (a[k] ?? 0) !== (b[k] ?? 0));
const ENRICHER = /@[A-Za-z]+\[[^\]]*\]|\[\[[\s\S]*?\]\]/g;

/** Return a list of problems; `!` marks errors that break the module, the rest are hints. */
export function compare(en, de) {
    const out = [];
    if (typeof de !== 'string' || !de.trim()) return ['!empty'];
    const e = diff(count(en, ENRICHER), count(de, ENRICHER));
    if (e.length) out.push(`!enricher ${e.join(' ')}`);
    const v = diff(count(en, /(?<!@Lookup\[|\$|\]|\))\{[\w.]+\}(?![^[]*\])/g), count(de, /(?<!@Lookup\[|\$|\]|\))\{[\w.]+\}(?![^[]*\])/g));
    if (v.length) out.push(`!placeholder ${v.join(' ')}`);
    for (const tag of new Set((de.match(/<\/?([a-z][a-z0-9]*)/gi) ?? []).map(x => x.replace(/[</]/g, '').toLowerCase()))) {
        if (['br', 'hr', 'img'].includes(tag)) continue;
        const o = (de.match(new RegExp(`<${tag}\\b`, 'gi')) ?? []).length;
        const c = (de.match(new RegExp(`</${tag}>`, 'gi')) ?? []).length;
        if (o !== c) out.push(`!unbalanced <${tag}>`);
    }
    const plain = s => s.replace(ENRICHER, ' ').replace(/<[^>]*>/g, ' ');
    const [pe, pd] = [plain(en), plain(de)];
    if (/<p\b/.test(en) !== /<p\b/.test(de)) out.push('!paragraph markup');
    const dice = s => (s.match(/\b\d*[dW]\d+\b/g) ?? []).map(x => x.replace(/[dW]/, 'd').replace(/^1d/, 'd')).sort();
    const [xe, xd] = [dice(pe), dice(pd)];
    if (xe.join() !== xd.join()) out.push(`dice ${xe} -> ${xd}`);
    if (/\b\d*d(4|6|8|10|12|20|100)\b/.test(pd)) out.push('!English die notation');
    const eng = pd.match(/\b(the|and|with|your|you|Hope|Fear|Close|Melee|Armor|roll|when)\b/g);
    if (eng) out.push(`english ${[...new Set(eng)]}`);
    if (en.length > 60 && (de.length < en.length * 0.55 || de.length > en.length * 2.1)) out.push(`length ${en.length} -> ${de.length}`);
    return out;
}
