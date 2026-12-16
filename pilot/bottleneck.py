"""Read one shift or benchmark the same SQL on disposable production history."""
import argparse
from contextlib import closing
from pathlib import Path
import platform
import sqlite3
from statistics import median
from time import perf_counter_ns

from pilot import shift_rows

SQL = Path(__file__).with_suffix(".sql").read_text(encoding="utf-8")
INDEX = "CREATE INDEX idx_part_shift ON part(shift_id)"


def report(db, shift):
    if not shift.strip():
        raise ValueError("Enter a shift ID")
    rows = db.execute(SQL, {"shift": shift}).fetchall()
    if not rows:
        raise ValueError(f"Unknown shift ID {shift!r}")
    return rows


def history(db, count):
    db.executescript(Path(__file__).with_name("schema.sql").read_text(encoding="utf-8"))
    with db:
        for i in range(count):
            data = shift_rows(42 + i)
            key = f"pilot-{i + 1:02d}"
            db.execute("INSERT INTO shift VALUES (?,?,?,?,?)", (key, *data["shift"][0][1:]))
            # IDs are local to each generated shift. Remap both ends of each link.
            offset = i * 600
            db.executemany("INSERT INTO part VALUES (?,?,?)",
                           ((n + offset, key, t) for n, _, t in data["part"]))
            db.executemany("INSERT INTO operation VALUES (?,?,?,?,?)",
                           ((n + offset, *rest) for n, *rest in data["operation"]))
            db.executemany("INSERT INTO downtime VALUES (?,?,?,?,?,?)",
                           ((None, key, *rest) for _, _, *rest in data["downtime"]))


def benchmark(db):
    history(db, 120)
    key = "pilot-01"
    print("Python", platform.python_version(), "SQLite", sqlite3.sqlite_version, key)
    for table in ("shift", "part", "operation", "downtime"):
        print(table, db.execute(f"SELECT COUNT(*) FROM {table}").fetchone()[0])
    expected = report(db, key)
    medians = []
    for indexed in (False, True):
        print("\n", INDEX if indexed else "Original schema")
        if indexed:
            db.execute(INDEX)
        db.execute("ANALYZE")
        for row in db.execute("EXPLAIN QUERY PLAN " + SQL, {"shift": key}):
            print(row[-1])
        samples = []
        for i in range(24):
            start = perf_counter_ns()
            rows = report(db, key)
            elapsed = (perf_counter_ns() - start) / 1e6
            if rows != expected:
                raise RuntimeError("Report mismatch")
            if i >= 3:
                samples.append(elapsed)
        medians.append(median(samples))
        print("ms after 3 warmups:", *(f"{v:.4f}" for v in samples))
        print(f"Median {medians[-1]:.3f} ms")
    print(f"PASS: all five rows identical across all runs. Ratio {medians[0]/medians[1]:.2f}x")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    commands = parser.add_subparsers(required=True, dest="command")
    commands.add_parser("benchmark")
    read = commands.add_parser("report")
    read.add_argument("database", type=Path)
    read.add_argument("shift")
    args = parser.parse_args()
    try:
        if args.command == "benchmark":
            with closing(sqlite3.connect(":memory:")) as db:
                db.execute("PRAGMA foreign_keys=ON")
                benchmark(db)
        else:
            uri = args.database.resolve().as_uri() + "?mode=ro"
            with closing(sqlite3.connect(uri, uri=True)) as db:
                result = report(db, args.shift)
                print("Station      Finished  Waiting  Active  Avg wait (min)  Downtime (min)")
                for name, done, waiting, active, wait, down in result:
                    print(f"{name:12} {done:8} {waiting:8} {active:7} {wait:15.2f} {down:15.2f}")
    except (ValueError, sqlite3.Error) as error:
        parser.error(str(error))
