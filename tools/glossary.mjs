// Render glossary/*.tsv as GLOSSAR.md. A `~` after the English term marks an unofficial translation.
import fs from 'node:fs';
import path from 'node:path';
import { ROOT } from './memory.mjs';

let out = '# Glossar\n\nEin Stern (\\*) hinter dem deutschen Begriff kennzeichnet eine **inoffizielle** Übersetzung (vor allem Hope & Fear).\nQuelle dieser Datei: `glossary/*.tsv`, erzeugt mit `npm run glossary`.\n';
for (const file of ['begriffe', 'namen', 'ausruestung', 'hope-and-fear']) {
    for (const line of fs.readFileSync(path.join(ROOT, `glossary/${file}.tsv`), 'utf8').split('\n')) {
        if (line.startsWith('# ')) out += `\n## ${line.slice(2)}\n\n| Englisch | Deutsch |\n| --- | --- |\n`;
        const [en, de] = line.split('\t');
        if (!de) continue;
        const unofficial = file === 'hope-and-fear' || en.endsWith('~');
        out += `| ${en.replace(/~$/, '')} | ${de.replaceAll('*', '\\*').replaceAll('|', '\\|')}${unofficial ? ' \\*' : ''} |\n`;
    }
}
fs.writeFileSync(path.join(ROOT, 'GLOSSAR.md'), out);
