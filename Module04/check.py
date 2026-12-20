"""Run independent tests on a private copy of the exported pitch database."""
import sqlite3
import sys
from contextlib import closing
from pathlib import Path


def blocked(c, sql, reason):
    try:
        c.execute(sql)
    except sqlite3.IntegrityError as e:
        if reason not in str(e):
            raise
    else:
        raise AssertionError('Expected rejection of ' + sql)


def check(db):
    db.execute('PRAGMA foreign_keys=ON')
    db.executescript(Path(__file__).with_name('actions.sql').read_text(encoding='utf8'))
    with db:
        db.execute("INSERT INTO improvement(id,task,owner) VALUES (1,'Time job ticket and staging','Mohamed')")
    # An invalid second statement must leave neither a partial edit nor a log entry.
    try:
        with db:
            db.execute("UPDATE improvement SET state='testing' WHERE id=1")
            db.execute("UPDATE improvement SET state='unknown' WHERE id=1")
    except sqlite3.IntegrityError as e:
        if 'Invalid action transition' not in str(e):
            raise
    else:
        raise AssertionError('Bad batch accepted')
    if db.execute('SELECT state FROM improvement').fetchall()!=[('proposed',)] or db.execute(
            'SELECT COUNT(*) FROM action_history').fetchone()!=(1,):
        raise AssertionError('Incomplete rollback')
    with db:
        blocked(db, "UPDATE improvement SET state='closed'", 'Invalid action transition')
        db.execute("UPDATE improvement SET state='testing'")
        db.execute("UPDATE improvement SET state='proposed'")
    log = db.execute('SELECT old_state,new_state FROM action_history ORDER BY seq').fetchall()
    if log != [(None,'proposed'),('proposed','testing'),('testing','proposed')]:
        raise AssertionError(log)
    print('PASS  Rejected batch rolled back. Simulated action history:', log)
    sign = "INSERT INTO signoff(approved_by) VALUES ('Gaber')"
    db.execute(sign)
    db.rollback()
    db.execute("UPDATE incident SET last_good_s=21600 WHERE shift_id='pilot-01'")
    blocked(db, sign, 'Review pickup')
    db.rollback()
    db.execute("DELETE FROM manifest WHERE specimen_id='pilot-0329'")
    blocked(db, sign, 'Review pickup')
    db.rollback()
    print('PASS  Cleared 250 accepted. Wider incident and incomplete pickup blocked.')


if __name__ == '__main__':
    uri = Path(sys.argv[1]).resolve().as_uri() + '?mode=ro'
    with closing(sqlite3.connect(uri, uri=True)) as src, closing(sqlite3.connect(':memory:')) as db:
        src.backup(db)
        check(db)
