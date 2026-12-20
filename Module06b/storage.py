"""Compare a keyed JSON lookup with a transaction in two SQLite sessions."""
import json
import sqlite3
import tempfile
from contextlib import closing
from pathlib import Path

settings = Path(__file__).resolve().parents[1] / 'evidence/part-7/settings.json'
rows = json.loads(settings.read_text(encoding='utf8'))
by_name = {r['scenario']: r for r in rows}
if len(rows) != len(by_name):
    raise ValueError('Duplicate scenario')
with tempfile.TemporaryDirectory() as folder:
    file = Path(folder) / 'settings.db'
    with closing(sqlite3.connect(file)) as a, closing(sqlite3.connect(file, timeout=0)) as b:
        a.execute('CREATE TABLE scenario (name TEXT PRIMARY KEY, config TEXT CHECK(json_valid(config)))')
        with a:
            a.executemany('INSERT INTO scenario VALUES (?,?)', [(k,json.dumps(v)) for k,v in by_name.items()])
        lookup = 'SELECT config FROM scenario WHERE name=?'
        for key in by_name:
            if json.loads(b.execute(lookup, (key,)).fetchone()[0]) != by_name[key]:
                raise AssertionError(key)
        print('PASS  Parameterized key lookups agree with the JSON file')
        a.execute('BEGIN IMMEDIATE')
        a.execute("DELETE FROM scenario WHERE name='baseline'")
        if b.execute(lookup, ('baseline',)).fetchone() is None:
            raise AssertionError('Uncommitted change visible')
        try:
            b.execute('BEGIN IMMEDIATE')
        except sqlite3.OperationalError as e:
            if e.sqlite_errorcode != sqlite3.SQLITE_BUSY:
                raise
        else:
            raise AssertionError('Second writer got the lock')
        a.rollback()
        b.execute('BEGIN IMMEDIATE')
        if b.execute('SELECT COUNT(*) FROM scenario').fetchone()[0] != len(rows):
            raise AssertionError('Rollback lost data')
        b.rollback()
        print('PASS  Reader saw committed settings. Second writer succeeded after rollback.')
