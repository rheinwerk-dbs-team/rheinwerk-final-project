"""Cross-check a nine-screen pitch export against source, CSVs and optional fresh simulations."""

import argparse
import csv
import io
import sqlite3
import subprocess
import sys
import tempfile
from contextlib import closing, redirect_stdout
from pathlib import Path

import check_dispatch

ROOT = Path(__file__).resolve().parents[2]
FAIR = ROOT / "presentation/fair"
SOURCE = FAIR / "source"
EVIDENCE = FAIR / "evidence"
HISTORY = SOURCE / "evidence/part-6"
sys.path.insert(0, str(SOURCE / "pilot"))
import pilot
import reporting_history as history
import station_report


def expect(label, actual, expected):
    if actual != expected:
        raise ValueError(f"{label} differs. Expected {str(expected)[:180]}, got {str(actual)[:180]}")


def csv_rows(path):
    with path.open(encoding="utf-8-sig", newline="") as stream:
        return list(csv.reader(stream))


def compare_csv(db, path, sql):
    rows = db.execute(sql)
    actual = [[column[0] for column in rows.description]]
    actual.extend(["" if v is None else str(v) for v in row] for row in rows)
    expected = csv_rows(path)
    expect(f"{path.name} line count", len(actual), len(expected))
    for line, (got, wanted) in enumerate(zip(actual, expected), 1):
        expect(f"{path.name} line {line}", got, wanted)


def check_pilot(db, work):
    target = work / "pilot.db"
    with redirect_stdout(io.StringIO()):
        pilot.generate(work, 42)
        pilot.load(work, target)
        pilot.load(work, target)
        station_report.run(target, "pilot-01")
    with closing(sqlite3.connect(target)) as fresh:
        for table in pilot.QUALITY_COLUMNS:
            filename = table + ".csv"
            expect(filename, csv_rows(work / filename),
                   csv_rows(ROOT / "evidence/part-1/pilot-data" / filename))
            select = f"SELECT * FROM {table}"
            expect(table, sorted(db.execute(select)), sorted(fresh.execute(select)))
        expect("released, packed, rejected, accepted, inspected",
               pilot.production_counts(fresh, "pilot-01", 27000), (600, 293, 79, 293, 373))
    live = history.station_rows(target)
    history.verify_handoff(live)
    expect("snapshot station rows", db.execute(history.READ_ROWS.format("station_report")).fetchall(), live)
    expect("machining", next(row[2:] for row in live if row[1] == "machining"),
           (373, 226, 1, 3045114, 600, 840))
    print("PASS  Eight seed-42 inputs, replay and five station rows match. 293 + 79 + 228 = 600.")


def check_release(db):
    compare_csv(db, EVIDENCE / "quality-window.csv", """
        SELECT specimen_id, measured_s, packed, original_quality, original_fit, new_fit, status
        FROM release_check WHERE exposed = 1 ORDER BY measured_s, specimen_id
    """)
    compare_csv(db, EVIDENCE / "recheck-priority.csv", """
        SELECT priority, specimen_id, original_fit, margin_um, measured_s, new_fit, status
        FROM recheck_priority ORDER BY priority
    """)
    expect("exposure", db.execute("""
        SELECT original_quality, packed, COUNT(*) FROM release_check
        WHERE exposed = 1 GROUP BY original_quality, packed ORDER BY 1, 2
    """).fetchall(), [("fail", 0, 7), ("pass", 0, 1), ("pass", 1, 44)])
    expect("remaining holds", db.execute("""
        SELECT COUNT(*) FROM recheck_priority WHERE status='hold'
    """).fetchone(), (42,))
    expect("rechecks", db.execute("""
        SELECT specimen_id, new_fit, status FROM recheck_priority
        WHERE new_fit IS NOT NULL ORDER BY priority
    """).fetchall(), [("pilot-0329", 84, "eligible"), ("pilot-0326", 165, "failed recheck")])
    check_dispatch.check(db)
    print("PASS  52 exposed, 44 ranked, 42 held. All 250 IDs match after rollback.")
    print("NOTE  Expanding the window to minute 360 would invalidate 20 listed IDs.")


def check_history(db):
    expect("historical queues", db.execute("""
        SELECT COUNT(*), COUNT(DISTINCT shift_id), MIN(waiting), MAX(waiting)
        FROM history WHERE station = 'machining'
    """).fetchone(), (120, 120, 222, 231))
    expect("historical coverage", db.execute("""
        SELECT shift_id FROM history GROUP BY shift_id
        HAVING COUNT(*) <> 5 OR COUNT(DISTINCT station) <> 5
    """).fetchall(), [])
    expected = [r[1:] for r in csv_rows(HISTORY / "station-totals.csv") if r[0] == "history"]
    groups = db.execute(history.ROLLUP.format("history"))
    expect("historical station totals", [list(map(str, row)) for row in groups], expected)
    print("PASS  120 historical shifts, five matching totals, machining queues of 222–231.")


def check_capacity(db):
    compare_csv(db, EVIDENCE / "capacity.csv", """
        SELECT seed AS future_seed, seconds AS transfer_s, packed AS packed_passes,
               failed, finish AS seconds_to_350 FROM moves ORDER BY seed, seconds
    """)
    expect("paired trial results", db.execute("""
        SELECT seconds, COUNT(*), MIN(seed), MAX(seed),
               MAX(CASE WHEN seed=42 THEN packed END), SUM(packed >= 350)
        FROM moves GROUP BY seconds ORDER BY seconds
    """).fetchall(), [(0, 500, 42, 541, 314, 0), (5, 500, 42, 541, 337, 2),
                     (10, 500, 42, 541, 364, 420), (15, 500, 42, 541, 396, 500)])
    compare_csv(db, EVIDENCE / "proposed-next-350.csv", """
        SELECT part_id, packed_s AS pack_finish_s, width_um, fit_um FROM proposed ORDER BY packed_s
    """)
    expect("planned, distinct, valid, overlap, exposed", db.execute("""
        SELECT COUNT(*), COUNT(DISTINCT p.part_id),
               SUM(p.packed_s BETWEEN 0 AND 27000 AND p.width_um BETWEEN 49900 AND 50100
                   AND p.fit_um BETWEEN 80 AND 160),
               COUNT(m.specimen_id), SUM(COALESCE(c.exposed, 0))
        FROM proposed p LEFT JOIN release_check c ON c.part_id=p.part_id
        LEFT JOIN manifest m ON m.specimen_id=printf('pilot-%04d',p.part_id)
    """).fetchone(), (350, 350, 350, 0, 0))
    expect("first 350 finishes at 15 seconds",
           db.execute("SELECT * FROM proposed ORDER BY packed_s").fetchall(),
           db.execute("""SELECT part_id, packed_s, width_um, fit_um FROM finishes
                         WHERE seconds=15 ORDER BY packed_s LIMIT 350""").fetchall())
    print("PASS  0 / 2 / 420 / 500 successes. 350 valid planned IDs, no overlap or exposed stock.")


def rebuild(db, work):
    import duckdb

    output = work / "history"
    with redirect_stdout(io.StringIO()):
        history.run(output, 120)
    with closing(duckdb.connect(":memory:")) as duck:
        for folder in (HISTORY, output):
            rows = duck.execute(history.READ_ROWS.format("read_parquet(?)"),
                                [str(folder / "station-history.parquet")]).fetchall()
            expect(f"history in {folder}", rows, db.execute(history.READ_ROWS.format("history")).fetchall())
    subprocess.run([sys.executable, SOURCE / "pilot/capacity.py"], cwd=work, check=True,
                   stdout=subprocess.DEVNULL)
    for name in ("capacity.csv", "proposed-next-350.csv"):
        expect(name, csv_rows(work / name), csv_rows(EVIDENCE / name))
    for seconds in (0, 5, 10, 15):
        compare_csv(db, work / f"finish-{seconds}.csv", f"""
            SELECT part_id, packed_s AS pack_finish_s, width_um, fit_um
            FROM finishes WHERE seconds={seconds} ORDER BY packed_s
        """)
    print("PASS  Rebuilt history, all 2,000 scenarios and the four example timelines match.")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("snapshot", type=Path, help="RheinWerk-pilot.sqlite from Database → Download")
    parser.add_argument("--rebuild", action="store_true", help="regenerate history with DuckDB and run capacity.py")
    args = parser.parse_args()
    uri = args.snapshot.resolve().as_uri() + "?mode=ro"
    with tempfile.TemporaryDirectory() as temp, closing(sqlite3.connect(uri, uri=True)) as db:
        if not db.execute("SELECT 1 FROM sqlite_schema WHERE name='audit'").fetchone():
            parser.error("Use the nine-screen pitch export after both rechecks, not the baseline pilot.")
        expect("foreign keys", db.execute("PRAGMA foreign_key_check").fetchall(), [])
        check_pilot(db, Path(temp))
        check_release(db)
        check_history(db)
        check_capacity(db)
        if args.rebuild:
            rebuild(db, Path(temp))


if __name__ == "__main__":
    main()
