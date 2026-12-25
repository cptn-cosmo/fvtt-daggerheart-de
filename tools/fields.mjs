// Shared description of which compendium fields hold translatable text.
import fs from 'node:fs';
import path from 'node:path';

export const PACKS = {
    classes: 'Item', subclasses: 'Item', domains: 'Item', ancestries: 'Item', communities: 'Item',
    weapons: 'Item', armors: 'Item', consumables: 'Item', loot: 'Item', beastforms: 'Item',
    transformations: 'Item', adversaries: 'Actor', environments: 'Actor',
    journals: 'JournalEntry', rolltables: 'RollTable'
};
const ITEM_PACKS = new Set(['weapons', 'armors', 'consumables', 'loot']);

export const packDir = (system, pack) =>
    path.join(system, 'src/packs', ITEM_PACKS.has(pack) ? `items/${pack}` : pack);

const walk = dir => fs.readdirSync(dir, { withFileTypes: true }).flatMap(e =>
    e.isDirectory() ? walk(path.join(dir, e.name)) : e.name.endsWith('.json') ? [path.join(dir, e.name)] : []);

/** Load a pack, split into documents and folders, in a stable order. */
export function loadPack(system, pack) {
    const all = walk(packDir(system, pack)).sort().map(f => JSON.parse(fs.readFileSync(f, 'utf8')));
    return {
        docs: all.filter(d => !d._key.startsWith('!folders')),
        folders: all.filter(d => d._key.startsWith('!folders'))
    };
}

const isText = s => typeof s === 'string' && /\p{L}{2}/u.test(s.replace(/<[^>]*>/g, ''));

const isRule = v => typeof v !== 'string';
const at = (o, p) => p.split('.').reduce((x, k) => x?.[k], o);
const put = (o, p, v) => {
    const keys = p.split('.');
    const last = keys.pop();
    keys.reduce((x, k) => (x[k] ??= {}), o)[last] = v;
};

/**
 * Collect the translated text of `source` as a sparse object, calling t(text, trail) for each leaf.
 * Shape: { field: 'dot.path' | {path, each: 'array'|'keyed'|'id', shape?} }.
 * Top-level keys are the field names of the Babele mapping; below that the result mirrors the source
 * document (arrays keyed by index or _id), which is what the `daggerheartDe` converter expects.
 */
export function project(source, shape, t, trail = '', nested = false) {
    const out = {};
    for (const [field, rule] of Object.entries(shape)) {
        const p = isRule(rule) ? rule.path : rule;
        const target = nested ? p : field;
        const value = at(source, p);
        if (value == null) continue;
        if (!isRule(rule)) {
            if (!isText(value)) continue;
            const de = t(value, trail + field);
            if (de !== undefined) put(out, target, de);
            continue;
        }
        const sub = {};
        const entries = Array.isArray(value) ? value.map((v, i) => [rule.each === 'id' ? v._id : String(i), v]) : Object.entries(value);
        for (const [key, entry] of entries) {
            if (rule.shape) {
                const r = project(entry, rule.shape, t, `${trail}${field}.${key}.`, true);
                if (Object.keys(r).length) sub[key] = r;
            } else if (isText(entry)) {
                const de = t(entry, `${trail}${field}.${key}`);
                if (de !== undefined) sub[key] = de;
            }
        }
        if (Object.keys(sub).length) put(out, target, sub);
    }
    return out;
}

const CHANGES = {
    path: 'system.changes', each: 'array',
    shape: { text: 'value', label: 'value.label', name: 'value.name' }
};
const EFFECTS = {
    path: 'effects', each: 'id',
    shape: { name: 'name', description: 'description', duration: 'system.duration.description', changes: CHANGES }
};
const ACTIONS = {
    path: 'system.actions', each: 'keyed',
    shape: {
        name: 'name', description: 'description',
        areas: { path: 'areas', each: 'array', shape: { name: 'name' } },
        countdown: { path: 'countdown', each: 'array', shape: { name: 'name' } }
    }
};
const ITEM = {
    name: 'name', description: 'system.description', gmNotes: 'system.gmNotes', examples: 'system.examples',
    questions: 'system.questions', attack: 'system.attack.name',
    backgroundQuestions: { path: 'system.backgroundQuestions', each: 'array' },
    connections: { path: 'system.connections', each: 'array' },
    advantageOn: { path: 'system.advantageOn', each: 'keyed', shape: { value: 'value' } },
    actions: ACTIONS, effects: EFFECTS
};
const ACTOR = {
    name: 'name', description: 'system.description', notes: 'system.notes',
    motivesAndTactics: 'system.motivesAndTactics', impulses: 'system.impulses', attack: 'system.attack.name',
    experiences: { path: 'system.experiences', each: 'keyed', shape: { name: 'name' } },
    potentialAdversaries: { path: 'system.potentialAdversaries', each: 'keyed', shape: { label: 'label' } },
    items: { path: 'items', each: 'id', shape: ITEM }, effects: EFFECTS
};
export const SHAPES = {
    Item: ITEM, Actor: ACTOR,
    JournalEntry: { name: 'name', pages: { path: 'pages', each: 'id', shape: { name: 'name', text: 'text.content' } } },
    RollTable: { name: 'name', description: 'description', results: { path: 'results', each: 'id', shape: { name: 'name', description: 'description' } } }
};

/** Babele field mapping equivalent to a shape. */
export function babeleMapping(type) {
    const mapping = Object.fromEntries(Object.entries(SHAPES[type]).map(([field, rule]) =>
        [field, isRule(rule) ? { path: rule.path, converter: 'daggerheartDe' } : rule]));
    if (type === 'Actor') mapping.tokenName = { path: 'prototypeToken.name', converter: 'name' };
    return mapping;
}

/** Roll formulas and enum keys share `changes[].value` with prose; only prose is translatable. */
const FORMULA = /@|^[-\d(]|^[a-z\d]+$/;
export function projectDoc(doc, type, t) {
    return project(doc, SHAPES[type], (text, p) => (/changes\.\d+\.text$/.test(p) && FORMULA.test(text) ? undefined : t(text, p)));
}

/** Pack folder labels plus the sidebar folders declared in system.json. */
export function sidebarFolders(system) {
    const collect = fs => fs.flatMap(f => [f.name, ...collect(f.folders ?? [])]);
    return collect(JSON.parse(fs.readFileSync(path.join(system, 'system.json'), 'utf8')).packFolders ?? []);
}
