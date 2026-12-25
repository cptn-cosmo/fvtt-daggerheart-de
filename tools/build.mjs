// Generate compendium/*.json. Usage: node tools/build.mjs <path to the daggerheart system source>
import fs from 'node:fs';
import path from 'node:path';
import { PACKS, babeleMapping, sidebarFolders } from './fields.mjs';
import { ROOT, loadLabels, loadMemory, loadOverrides, visitPack, write } from './memory.mjs';

const system = process.argv[2] ?? process.env.DAGGERHEART_SRC;
if (!system) throw new Error('Path to the daggerheart system source is required.');

const labels = loadLabels();
const overrides = loadOverrides();
const usedOverrides = new Set();
const missing = [];
const label = (kind, en) => {
    if (!labels[kind][en]) missing.push(`${kind}: ${en}`);
    return labels[kind][en] ?? en;
};
const out = path.join(ROOT, 'compendium');
fs.rmSync(out, { recursive: true, force: true });

for (const pack of Object.keys(PACKS)) {
    const memory = loadMemory(pack);
    const { entries, folders } = visitPack(system, pack, (text, { doc, field }) => {
        const key = `${pack}/${doc._id}/${field}`;
        if (overrides[key]?.en === text) {
            usedOverrides.add(key);
            return overrides[key].de;
        }
        if (!(text in memory)) missing.push(`${pack}: ${doc.name} (${field}): ${text.slice(0, 80)}`);
        return memory[text];
    });
    write(path.join(out, `daggerheart.${pack}.json`), {
        label: label('packs', pack),
        folders: Object.fromEntries(folders.map(f => [f.name, label('folders', f.name)])),
        mapping: babeleMapping(PACKS[pack]),
        entries
    });
}
write(path.join(out, 'daggerheart._packs-folders.json'), {
    entries: Object.fromEntries(sidebarFolders(system).map(name => [name, label('folders', name)]))
});

const stale = Object.keys(overrides).filter(k => !usedOverrides.has(k));
if (stale.length) console.warn(`Veraltete Einträge in overrides.json:\n  ${stale.join('\n  ')}`);
if (missing.length) {
    console.error(`${missing.length} Texte ohne Übersetzung:\n  ${missing.join('\n  ')}`);
    process.exitCode = 1;
} else console.log('Kompendien vollständig übersetzt.');
