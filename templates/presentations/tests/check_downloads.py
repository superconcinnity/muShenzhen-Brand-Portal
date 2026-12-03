"""Run each public ZIP as downloaded, including a BOM and a legacy locale."""
import json
import os
from pathlib import Path
import subprocess
import sys
from tempfile import TemporaryDirectory
from zipfile import ZipFile

ROOT = Path(__file__).resolve().parents[1]

for brand in ('mushenzhen', 'garage', 'human-flourishing'):
    with TemporaryDirectory() as temp:
        work = Path(temp)
        with ZipFile(ROOT / 'downloads' / f'{brand}-html-agent.zip') as archive:
            for member in archive.namelist():
                source = ROOT.parents[1] / member if member == 'USAGE.md' else ROOT / member
                packed, current = archive.read(member), source.read_bytes()
                if source.suffix in {'.py', '.html', '.svg', '.md', '.json', '.txt'}:
                    packed = packed.replace(b'\r\n', b'\n')
                    current = current.replace(b'\r\n', b'\n')
                assert packed == current, f'Stale {brand}/{member}'
            archive.extractall(work)
        config = work / brand / 'content.example.json'
        content = json.loads(config.read_text(encoding='utf-8'))
        config.write_text(json.dumps(content, ensure_ascii=False), encoding='utf-8-sig')
        output = work / 'deck' / 'index.html'
        subprocess.run(
            [sys.executable, '-X', 'utf8=0', str(work / 'render.py'), str(config), str(output)],
            env={**os.environ, 'LC_ALL': 'C', 'PYTHONCOERCECLOCALE': '0', 'PYTHONIOENCODING': 'ascii'},
            check=True,
        )
        assert output.read_text(encoding='utf-8').count('<section class="slide"') == len(content['slides'])
        print(f'{brand} ZIP passed')
