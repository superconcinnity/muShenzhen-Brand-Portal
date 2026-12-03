"""Refresh the files in the public per-brand ZIPs from their canonical sources."""
from pathlib import Path
from tempfile import TemporaryDirectory
from zipfile import ZipFile

ROOT = Path(__file__).resolve().parent


def refresh(archive):
    with TemporaryDirectory(dir=archive.parent) as temp:
        target = Path(temp) / archive.name
        with ZipFile(archive) as old, ZipFile(target, 'w') as new:
            for entry in old.infolist():
                source = ROOT / entry.filename
                if entry.filename == 'USAGE.md':
                    source = ROOT.parents[1] / entry.filename
                new.writestr(entry, source.read_bytes())
        target.replace(archive)


if __name__ == '__main__':
    for brand in ('mushenzhen', 'garage', 'human-flourishing'):
        refresh(ROOT / 'downloads' / f'{brand}-html-agent.zip')
