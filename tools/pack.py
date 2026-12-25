"""Create dist/daggerheart-de.zip and dist/module.json (only the files Foundry needs).

python3 tools/pack.py [version]   the version defaults to the one in module.json
"""
import json, pathlib, re, sys, zipfile
root = pathlib.Path(__file__).resolve().parent.parent
module = json.loads((root / 'module.json').read_text(encoding='utf-8'))
version = sys.argv[1].removeprefix('v') if len(sys.argv) > 1 else module['version']
if not re.fullmatch(r'\d+\.\d+\.\d+(-[0-9A-Za-z.-]+)?', version):
    sys.exit(f'Invalid version: {version}')
name = module['id']
module['version'] = version
module['manifest'] = f"{module['url']}/releases/latest/download/module.json"
module['download'] = f"{module['url']}/releases/download/v{version}/{name}.zip"
manifest = json.dumps(module, ensure_ascii=False, indent=4) + '\n'

dist = root / 'dist'
dist.mkdir(exist_ok=True)
(dist / 'module.json').write_text(manifest, encoding='utf-8')
with zipfile.ZipFile(dist / f'{name}.zip', 'w', zipfile.ZIP_DEFLATED) as z:
    z.writestr(f'{name}/module.json', manifest)
    for entry in ['LICENSE', 'README.md', 'scripts', 'lang', 'compendium']:
        path = root / entry
        for f in sorted(path.rglob('*')) if path.is_dir() else [path]:
            if f.is_file():
                z.write(f, f'{name}/{f.relative_to(root)}')
print(f'{name} {version}: {dist}')
