"""Create daggerheart-de.zip for manual installation (only the files Foundry needs)."""
import json, pathlib, zipfile
root = pathlib.Path(__file__).resolve().parent.parent
module = json.loads((root / 'module.json').read_text(encoding='utf-8'))
target = root / f"{module['id']}.zip"
with zipfile.ZipFile(target, 'w', zipfile.ZIP_DEFLATED) as z:
    for name in ['module.json', 'LICENSE', 'README.md', 'scripts', 'lang', 'compendium']:
        path = root / name
        for f in sorted(path.rglob('*')) if path.is_dir() else [path]:
            if f.is_file():
                z.write(f, f"{module['id']}/{f.relative_to(root)}")
print(target)
