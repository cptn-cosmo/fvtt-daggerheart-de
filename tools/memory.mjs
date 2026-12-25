// Translation memory: translations/<pack>.json (official wording and own text for the core rules),
// translations/hope-and-fear/<pack>.json (unofficial) and translations/overrides.json (single fields).
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { PACKS, loadPack, projectDoc } from './fields.mjs';
import { mapBlocks } from './text.mjs';

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const T = path.join(ROOT, 'translations');
export const read = file => JSON.parse(fs.readFileSync(file, 'utf8'));
export const write = (file, data) => {
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, `${JSON.stringify(data, null, 4)}\n`);
};
const optional = file => (fs.existsSync(file) ? read(file) : {});
export const packFile = (pack, hf = false) => path.join(T, hf ? 'hope-and-fear' : '', `${pack}.json`);
export const loadMemory = pack => ({ ...optional(packFile(pack, true)), ...optional(packFile(pack)) });
export const loadOverrides = () => optional(path.join(T, 'overrides.json'));
export const loadLabels = () => read(path.join(T, 'labels.json'));
export const isHopeAndFear = doc => /Fear/.test(doc.system?.attribution?.source ?? '');

/** Walk every translatable string of a pack; journal pages are visited block by block. */
export function visitPack(system, pack, visit) {
    const type = PACKS[pack];
    const { docs, folders } = loadPack(system, pack);
    const entries = {};
    for (const doc of docs) {
        const entry = projectDoc(doc, type, (text, field) => {
            const t = s => visit(s, { doc, field });
            return type === 'JournalEntry' && field.endsWith('text') ? mapBlocks(text, t) : t(text);
        });
        entries[doc._id] = entry;
    }
    return { entries, folders };
}
