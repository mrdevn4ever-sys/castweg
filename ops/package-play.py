"""Create an offline and LAN play kit with an explicit runtime allowlist."""
import sys
from pathlib import Path
from zipfile import ZipFile, ZIP_DEFLATED
base = Path(__file__).resolve().parents[1]
files = ['server.mjs', 'Play-WiFi.cmd', 'Start-Windows.cmd',
         'ops/world.mjs', 'ops/lan.mjs', 'ops/purchases.mjs', 'ops/accounts.mjs',
         'ops/billing/package.json', 'docs/Castaway_Theater.html',
         'docs/Castaway_Harbor.html', 'docs/Play.txt']
files += ['web/' + name for name in (
    'sim.js home.js atmosphere.js actors.js structures.js island.js scene.js art.js port.js farm.js '
    'overlay.js payments.js app.js index.html sigil.svg style.css manifest.webmanifest '
    'display.ttf bold.ttf body.ttf mono.ttf wreck.png shore.png').split()]
files += [str(p.relative_to(base)) for p in sorted((base / 'licenses').glob('*.txt'))]
assert set((base / 'web').iterdir()) == {base / f for f in files if f.startswith('web/')}
out = Path(sys.argv[1])
with ZipFile(out, 'x', compression=ZIP_DEFLATED, compresslevel=8) as kit:
    for name in files:
        path = base / name
        if path.is_symlink() or not path.is_file():
            raise RuntimeError(name)
        target = 'Read-me.txt' if name == 'docs/Play.txt' else Path(name).as_posix()
        kit.write(path, 'Castaway/' + target)
with ZipFile(out) as kit:
    assert len(kit.namelist()) == len(files) and kit.testzip() is None
    print(len(files), 'files verified', out.stat().st_size, 'bytes')
