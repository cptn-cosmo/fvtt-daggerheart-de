// Compare with a new system version.
//   node tools/update.mjs <system>          lists changes and writes todo.json with every untranslated string
//   node tools/update.mjs <system> --apply  merges the filled-in todo.json and refreshes tools/en.json
import fs from 'node:fs';
import path from 'node:path';
import { PACKS } from './fields.mjs';
import { ROOT, isHopeAndFear, loadMemory, packFile, read, visitPack, write } from './memory.mjs';
import { compare } from './text.mjs';

const system = process.argv.slice(2).find(a => !a.startsWith('--')) ?? process.env.DAGGERHEART_SRC;
if (!system) throw new Error('Path to the daggerheart system source is required.');
const todoFile = path.join(ROOT, 'todo.json');
const deFile = path.join(ROOT, 'lang/de.json');
const refFile = path.join(ROOT, 'tools/en.json');

const flat = (o, p = '') => Object.entries(o).flatMap(([k, v]) => (typeof v === 'object' ? flat(v, `${p}${k}.`) : [[p + k, v]]));
const en = read(path.join(system, 'lang/en.json'));
const reference = Object.fromEntries(flat(read(refFile)));
const german = Object.fromEntries(flat(read(deFile)));
const current = Object.fromEntries(flat(en));

if (process.argv.includes('--apply')) {
    const todo = read(todoFile);
    const bad = [];
    const usable = (text, de) => {
        if (!de) return false;
        const errors = compare(text, de).filter(p => p.startsWith('!'));
        if (errors.length) bad.push(`${text.slice(0, 60)}: ${errors.join('; ')}`);
        return !errors.length;
    };
    for (const [key, { en: text, de }] of Object.entries(todo.ui ?? {})) if (usable(text, de)) german[key] = de;
    const refNow = {};
    const rebuild = (o, p, pick) => Object.fromEntries(Object.entries(o).flatMap(([k, v]) => {
        if (typeof v === 'object') return [[k, rebuild(v, `${p}${k}.`, pick)]];
        const value = pick(p + k, v);
        return value === undefined ? [] : [[k, value]];
    }));
    // Keys that are still untranslated keep their old reference text, so that they are reported again.
    for (const [key, text] of Object.entries(current)) refNow[key] = todo.ui?.[key] && german[key] !== todo.ui[key].de ? reference[key] : text;
    write(deFile, rebuild(en, '', key => german[key]));
    write(refFile, rebuild(en, '', key => refNow[key]));
    for (const layer of ['core', 'hopeAndFear']) for (const [pack, strings] of Object.entries(todo[layer] ?? {})) {
        const file = packFile(pack, layer === 'hopeAndFear');
        const memory = fs.existsSync(file) ? read(file) : {};
        for (const [text, de] of Object.entries(strings)) if (usable(text, de)) memory[text] = de;
        write(file, memory);
    }
    if (bad.length) {
        console.error(`Nicht übernommen:\n  ${bad.join('\n  ')}`);
        process.exitCode = 1;
    }
} else {
    const todo = { ui: {}, core: {}, hopeAndFear: {} };
    for (const [key, text] of Object.entries(current)) {
        if (text && (reference[key] !== text || german[key] === undefined)) todo.ui[key] = { en: text, de: '', previous: german[key] };
    }
    let unused = 0;
    for (const pack of Object.keys(PACKS)) {
        const memory = loadMemory(pack);
        const seen = new Set();
        visitPack(system, pack, (text, { doc }) => {
            seen.add(text);
            if (!(text in memory)) ((todo[isHopeAndFear(doc) ? 'hopeAndFear' : 'core'][pack] ??= {})[text] = '');
            return undefined;
        });
        unused += Object.keys(memory).filter(k => !seen.has(k)).length;
    }
    const removed = Object.keys(reference).filter(k => !(k in current)).length;
    const packs = ['core', 'hopeAndFear'].flatMap(l => Object.values(todo[l])).reduce((n, o) => n + Object.keys(o).length, 0);
    write(todoFile, todo);
    console.log(`Oberfläche: ${Object.keys(todo.ui).length} neu oder geändert, ${removed} entfallen`);
    console.log(`Kompendien: ${packs} ohne Übersetzung, ${unused} nicht mehr verwendet`);
    console.log(`Details: ${todoFile}`);
}
