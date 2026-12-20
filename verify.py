"""Verify the team modules from the repo root. No changes to the pitch or its export."""
import argparse
import csv
import json
import sqlite3
import subprocess
import sys
import tempfile
from contextlib import closing
from pathlib import Path

ROOT = Path(__file__).resolve().parent


def run(*args, quiet=False):
    subprocess.run([sys.executable, '-X', 'utf8', *args], cwd=ROOT, check=True,
                   stdout=subprocess.DEVNULL if quiet else None)


def check_export(snapshot):
    with closing(sqlite3.connect(snapshot.as_uri() + '?mode=ro', uri=True)) as db:
        for folder in sorted(ROOT.glob('Module0*')):
            query = (folder / 'check.sql').read_text(encoding='utf8')
            expected = json.loads((folder / 'expected.json').read_text())
            rows = [list(r) for r in db.execute(query)]
            if rows != expected:
                raise ValueError(f'{folder.name}: expected {expected}, got {rows}')
            print('PASS ', folder.name, rows, flush=True)


def check_baseline():
    with tempfile.TemporaryDirectory() as tmp:
        base = Path(tmp)
        data = base / 'pilot'
        file = base / 'baseline.db'
        run('pilot/pilot.py', 'generate', data, '--seed', '42')
        for _ in range(2):
            run('pilot/pilot.py', 'load', data, file)
        with closing(sqlite3.connect(file)) as db:
            if db.execute('PRAGMA foreign_key_check').fetchall():
                raise ValueError('Broken reference')
            sql = (ROOT / 'evidence/part-2/export.sql').read_text(encoding='utf8')
            chunks = sql.split('.once ')[1:]
            if len(chunks) != 3:
                raise ValueError('Expected three trace queries')
            for chunk in chunks:
                path, query = chunk.split('\n', 1)
                name = Path(path.strip()).name
                cursor = db.execute(query.split(';')[0])
                rows = [[field[0] for field in cursor.description]]
                rows.extend(['' if v is None else str(v) for v in row] for row in cursor)
                with (ROOT / 'evidence/part-2/results' / name).open(encoding='utf-8-sig',newline='') as f:
                    if rows != list(csv.reader(f)):
                        raise ValueError('Trace mismatch: ' + name)
                print('PASS ', name, len(rows)-1)
        run('pilot/production_trials.py', base / 'trials', quiet=True)
        for name in ['trial-results.csv','stations.csv','settings.json']:
            if (base / 'trials' / name).read_text() != (ROOT / 'evidence/part-7' / name).read_text():
                raise ValueError('Trial mismatch: ' + name)
        print('PASS  Baseline and two single-shift alternatives', flush=True)


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('snapshot', type=Path, help='SQLite file from Database > Download .sqlite')
    parser.add_argument('--rebuild', action='store_true', help='Also regenerate the history and 2,000 scenarios')
    args = parser.parse_args()
    snapshot = args.snapshot.resolve(strict=True)
    check_export(snapshot)
    check_baseline()
    run('-m', 'unittest', 'discover', '-s', 'pilot')
    run('Module04/check.py', snapshot)
    run('Module06b/storage.py')
    run('docs/review/verify.py', snapshot, *(['--rebuild'] if args.rebuild else []))
