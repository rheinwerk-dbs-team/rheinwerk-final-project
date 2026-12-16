"""Verify the completed pitch snapshot. All dispatch tests use a private RAM copy."""

import argparse
import csv
import sqlite3
from contextlib import closing, contextmanager
from pathlib import Path


PICKUP = Path(__file__).resolve().parents[2] / "presentation/fair/evidence/first-250.csv"
SCAN = "INSERT INTO manifest VALUES (?)"
REMOVE = "DELETE FROM manifest WHERE specimen_id='pilot-0329'"
RECHECK = "INSERT INTO recheck VALUES (?, 'QC-02', 120, 'test', 'approve')"
BLOCK = "Quality gate blocked this housing"


def require(condition, message):
    if not condition:
        raise AssertionError(message)


def expect_block(db, sql, specimen_id, reason):
    try:
        db.execute(sql, (specimen_id,))
    except sqlite3.IntegrityError as exc:
        require(reason in str(exc), f"{specimen_id}: unexpected constraint: {exc}")
    else:
        raise AssertionError(f"{specimen_id}: expected rejection: {reason}")


def listed(db):
    return [row[0] for row in db.execute("SELECT specimen_id FROM manifest ORDER BY specimen_id")]


def ineligible(db):
    return db.execute("""
        SELECT COUNT(*) FROM manifest LEFT JOIN release_check USING (specimen_id)
        WHERE status IS NOT 'eligible'
    """).fetchone()[0]


@contextmanager
def trial(db):
    db.execute("BEGIN")
    try:
        yield
    finally:
        db.execute("ROLLBACK")


def check(source):
    """Check the two-recheck snapshot exported from the nine-screen pitch."""
    with closing(sqlite3.connect(":memory:")) as db:
        source.backup(db)
        db.execute("PRAGMA foreign_keys=ON")
        before = listed(db)
        with PICKUP.open(encoding="utf-8-sig", newline="") as stream:
            expected = sorted(row["specimen_id"] for row in csv.DictReader(stream))
        require(len(set(before)) == len(before) == 250 and before == expected, "Wrong pickup IDs")
        require(ineligible(db) == 0, "Ineligible or missing housing on pickup list")
        log = db.execute("SELECT event FROM audit ORDER BY seq").fetchall()
        require(len(log) == 9 and log[7][0].startswith("A bad swap"), "Check pitch audit events")

        with trial(db):
            db.execute(REMOVE)
            require(len(listed(db)) == 249, "Removal did not take effect")
            expect_block(db, SCAN, "pilot-0326", BLOCK)
            require(len(listed(db)) == 249, "ABORT should leave the deletion in place")
        require(listed(db) == before, "Rollback changed membership")

        with trial(db):
            db.execute(REMOVE)
            db.execute(SCAN, ("pilot-0329",))
            require(listed(db) == before, "Approved scan failed")
            expect_block(db, SCAN, "pilot-0329", "UNIQUE constraint failed: manifest.specimen_id")
            expect_block(db, SCAN, "pilot-0365", BLOCK)
            expect_block(db, "UPDATE manifest SET specimen_id=? WHERE specimen_id='pilot-0329'",
                         "pilot-0326", "Remove the old entry and scan the new part")

        with trial(db):
            # Ranks 1 and 2 have results. Skip pending 3, then try it in order.
            expect_block(db, RECHECK, "pilot-0368", "Recheck the highest-priority")
            db.execute(RECHECK, ("pilot-0365",))
            status = db.execute("SELECT status FROM release_check WHERE specimen_id='pilot-0365'")
            require(status.fetchone() == ("eligible",), "Valid next recheck failed")

        with trial(db):
            # Both triggers reject this ID. Isolate check_scope on the RAM copy.
            db.execute("DROP TRIGGER require_next_recheck")
            expect_block(db, RECHECK, "pilot-0002", "outside the packed hold list")

        with trial(db):
            # An in-range hold stays at the head of the queue, but has a recheck row.
            db.execute("INSERT INTO recheck VALUES ('pilot-0365','QC-02',120,'test','hold')")
            expect_block(db, RECHECK, "pilot-0368", "Recheck the highest-priority")
            expect_block(db, RECHECK, "pilot-0365", "UNIQUE constraint failed: recheck.specimen_id")

        try:
            with trial(db):
                db.execute(REMOVE)
                raise InterruptedError("Simulated interruption before second scan")
        except InterruptedError:
            require(listed(db) == before, "Interrupted batch left a partial pickup")

        with trial(db):
            db.execute("UPDATE incident SET last_good_s=21600 WHERE shift_id='pilot-01'")
            require(listed(db) == before and ineligible(db) == 20, "Check the wider alert window")
            require(db.execute("SELECT event FROM audit ORDER BY seq").fetchall() == log,
                    "Direct incident edit unexpectedly changed the app log")
        require(listed(db) == before and ineligible(db) == 0, "Original pickup was not restored")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("snapshot", type=Path)
    args = parser.parse_args()
    with closing(sqlite3.connect(args.snapshot.resolve().as_uri() + "?mode=ro", uri=True)) as source:
        check(source)
    print("Dispatch checks passed. Widening the alert to minute 360 would hold 20 of the 250.")
