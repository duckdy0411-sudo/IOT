from pathlib import Path
import hashlib
import json
import zipfile
import argparse

parser = argparse.ArgumentParser(description='Package NoiseWatch; verify a candidate before replacing the final release.')
parser.add_argument('--candidate', action='store_true', help='Build a separate candidate without claiming prior clean-install verification.')
args = parser.parse_args()

root = Path(__file__).resolve().parent.parent
output = root / 'dist' / ('noisewatch-4-tram-code-candidate.zip' if args.candidate else 'noisewatch-4-tram-code.zip')
output.parent.mkdir(exist_ok=True)
files = {}

def add(path):
    path = root / path
    if not path.is_file():
        raise RuntimeError('Missing release file: ' + str(path))
    files[path.relative_to(root).as_posix()] = path

for name in ['README.md', 'TEST-REPORT.md', '.env.example', 'TELEGRAM.md', 'WEB-MODES.md', '.gitignore', 'platformio.ini', 'wokwi.toml',
             'diagram.json', 'libraries.txt', 'package.json', 'package-lock.json',
             'Mo-Airwatch.vbs', 'Khoi-dong-lai-NoiseWatch.vbs', 'start-dashboard.ps1', 'start-four-stations.ps1', 'sketch.ino',
             'CONG-VIEC-HOAN-THIEN-DO-AN.txt']:
    add(name)
for directory in ['middleware', 'tests', 'tools', 'ho-so']:
    for path in (root / directory).rglob('*'):
        if path.is_file() and '__pycache__' not in path.parts:
            add(path.relative_to(root))
add('src/main.cpp')
for name in ['station.html', 'station.js', 'station.css', 'station-picker.js', 'noise-policy.js', 'index.html', 'experience.html', 'experience.js', 'experience.css', 'mic.html', 'mic.js', 'mic-core.js', 'mic.css']:
    add('website/' + name)
for node in ['N01', 'N02', 'N03', 'N04']:
    base = '4-tram-wokwi/' + node + '/'
    for name in ['src/main.cpp', 'diagram.json', 'platformio.ini', 'wokwi.toml',
                 'copy-firmware.py', 'README.txt', 'firmware/firmware.bin', 'firmware/firmware.elf']:
        add(base + name)
    if (node + '\0').encode() not in files[base + 'firmware/firmware.bin'].read_bytes():
        raise RuntimeError('Wrong firmware identity: ' + node)

prefix = 'noisewatch-4-tram/'
manifest = {name: hashlib.sha256(path.read_bytes()).hexdigest() for name, path in files.items()}
smoke_path = root / 'data' / 'verification' / 'release-smoke.json'
if not args.candidate:
    if not smoke_path.is_file():
        raise RuntimeError('Build and verify --candidate before creating the final release')
    smoke = json.loads(smoke_path.read_text(encoding='utf-8'))
    if smoke.get('status') != 'PASS' or not smoke.get('testedRuntimeFiles'):
        raise RuntimeError('Clean-install verification must pass before creating the final release')
    runtime = {name: digest for name, digest in manifest.items()
               if name.startswith(('middleware/', 'website/', 'tests/'))
               or (name.startswith('tools/') and name.endswith('.cjs'))
               or name in ('package.json', 'package-lock.json')}
    if runtime != smoke['testedRuntimeFiles']:
        raise RuntimeError('Runtime changed after clean-install verification; build and verify --candidate again')
with zipfile.ZipFile(output, 'w', zipfile.ZIP_DEFLATED, compresslevel=9) as archive:
    for name, path in sorted(files.items()):
        archive.write(path, prefix + name)
    archive.writestr(prefix + 'verification/SHA256.json', json.dumps(manifest, indent=2))
    for name in ['fleet-wokwi-verification.json', 'wokwi-verification.json']:
        path = root / 'data' / name
        if path.is_file():
            archive.write(path, prefix + 'verification/' + name)
    evidence = root / 'data' / 'verification'
    for path in sorted(evidence.glob('*.json')):
        if args.candidate and path.name == 'release-smoke.json':
            continue
        if path.name in ['n01-lifecycle.json', 'four-station-outage.json', 'release-smoke.json', 'browser-review.json', 'mic-review.json', 'mqtt-observability.json', 'mqtt-reconnect.json'] or path.name.startswith(('telegram-n01-', 'n01-')):
            archive.write(path, prefix + 'verification/' + path.name)
    browser_output = root / 'output' / 'browser-review'
    if browser_output.is_dir():
        for path in sorted(browser_output.iterdir()):
            if path.is_file() and path.suffix in ('.png', '.pdf', '.csv') and path.name != 'failure.png':
                archive.write(path, prefix + 'verification/browser-review/' + path.name)
    mic_output = root / 'output' / 'mic-review'
    if mic_output.is_dir():
        for path in sorted(mic_output.iterdir()):
            if path.is_file() and path.suffix in ('.png', '.csv') and path.name != 'failure.png':
                archive.write(path, prefix + 'verification/mic-review/' + path.name)
with zipfile.ZipFile(output) as archive:
    if archive.testzip() is not None:
        raise RuntimeError('ZIP integrity failure')
    for name, digest in manifest.items():
        if hashlib.sha256(archive.read(prefix + name)).hexdigest() != digest:
            raise RuntimeError('Hash mismatch: ' + name)
    if any(Path(name).name == '.env' for name in archive.namelist()):
        raise RuntimeError('Private configuration was included')
    config = root / '.env'
    if config.is_file():
        import re
        match = re.search(r'^TELEGRAM_BOT_TOKEN=(.+)$', config.read_text(encoding='utf-8'), re.M)
        if match:
            token = match.group(1).strip().strip('\"\'').encode()
            if token and any(token in archive.read(name) for name in archive.namelist()):
                raise RuntimeError('Private bot token detected in release')
print(json.dumps({'file': str(output), 'bytes': output.stat().st_size, 'source_files': len(files)}, indent=2))
