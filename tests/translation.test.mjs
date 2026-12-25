import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { overlay } from '../scripts/overlay.mjs';
import { PACKS } from '../tools/fields.mjs';
import { ROOT, packFile, read } from '../tools/memory.mjs';
import { compare } from '../tools/text.mjs';

const errors = (en, de) => compare(en, de).filter(p => p.startsWith('!'));

test('overlay replaces only translated strings', () => {
    const source = { a: { x1: { name: 'Hit', cost: 2, areas: [{ name: 'Cone', size: 3 }] } }, list: [{ _id: 'q', name: 'One' }, { _id: 'r', name: 'Two' }] };
    const copy = structuredClone(source);
    const out = overlay(source, { a: { x1: { name: 'Treffer', areas: { 0: { name: 'Kegel' } } }, gone: { name: 'Weg' } }, list: { r: { name: 'Zwei' } } });
    assert.deepEqual(out, { a: { x1: { name: 'Treffer', cost: 2, areas: [{ name: 'Kegel', size: 3 }] } }, list: [{ _id: 'q', name: 'One' }, { _id: 'r', name: 'Zwei' }] });
    assert.deepEqual(source, copy, 'source data must stay untouched');
});

test('overlay ignores mismatching shapes and missing data', () => {
    assert.equal(overlay(undefined, { a: 'b' }), undefined);
    assert.equal(overlay(3, 'drei'), 3);
    assert.deepEqual(overlay({ a: 'x' }, 'text'), { a: 'x' });
    assert.deepEqual(overlay(['x', 'y'], { 1: 'z' }), ['x', 'z']);
});

test('interface: same keys as the English reference, placeholders intact', () => {
    const flat = (o, p = '') => Object.entries(o).flatMap(([k, v]) => (typeof v === 'object' ? flat(v, `${p}${k}.`) : [[p + k, v]]));
    const de = Object.fromEntries(flat(read(path.join(ROOT, 'lang/de.json'))));
    const en = flat(read(path.join(ROOT, 'tools/en.json')));
    assert.deepEqual(Object.keys(de).sort(), en.map(([k]) => k).sort());
    for (const [key, text] of en) if (text) assert.deepEqual(errors(text, de[key]), [], key);
});

for (const pack of Object.keys(PACKS)) test(`memory: ${pack}`, () => {
    for (const hf of [false, true]) {
        const file = packFile(pack, hf);
        if (fs.existsSync(file)) for (const [en, de] of Object.entries(read(file))) assert.deepEqual(errors(en, de), [], en.slice(0, 80));
    }
});

test('compendium files exist for every pack', () => {
    for (const pack of Object.keys(PACKS)) {
        const data = read(path.join(ROOT, `compendium/daggerheart.${pack}.json`));
        assert.ok(data.label && Object.keys(data.entries).length, pack);
    }
});
