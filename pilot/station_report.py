"""Rebuild one shift's station summary alongside the read-only pilot database."""

import argparse
import csv
import platform
import sqlite3
import sys
from contextlib import closing
from pathlib import Path
from statistics import median
from time import perf_counter

LIVE = Path(__file__).with_suffix(".sql").read_text(encoding="utf-8")
COLUMNS = "shift_id, station, finished, waiting, active, wait_s, arrivals, downtime_s"
COPY = f"SELECT {COLUMNS} FROM station_report WHERE shift_id = :shift ORDER BY station"
SCHEMA = """
CREATE TABLE IF NOT EXISTS station_report (
    shift_id TEXT NOT NULL,
    station TEXT NOT NULL,
    finished INTEGER NOT NULL CHECK (finished >= 0),
    waiting INTEGER NOT NULL CHECK (waiting >= 0),
    active INTEGER NOT NULL CHECK (active >= 0),
    wait_s INTEGER NOT NULL CHECK (wait_s >= 0),
    arrivals INTEGER NOT NULL CHECK (arrivals = finished + waiting + active),
    downtime_s INTEGER NOT NULL CHECK (downtime_s >= 0),
    PRIMARY KEY (shift_id, station)
) STRICT, WITHOUT ROWID
"""


def refresh(db, params):
    # A failed insert must leave the previous report intact.
    with db:
        db.execute("DELETE FROM station_report WHERE shift_id = :shift", params)
        db.execute(f"INSERT INTO station_report ({COLUMNS}) " + LIVE, params)
        if db.execute("SELECT changes()").fetchone()[0] != 5:
            raise ValueError("Expected five stations for the selected shift")


def verify(db, params, expected):
    if db.execute(COPY, params).fetchall() != expected:
        raise ValueError("The reporting copy differs from the live rows")


def benchmark(db, params, expected):
    # Both reads and the refresh have already run once. Time complete fetches.
    times = {"Live read": [], "Copy read": [], "Refresh including commit": []}
    queries = [("Live read", LIVE), ("Copy read", COPY)]
    for i in range(7):
        start = perf_counter()
        refresh(db, params)
        times["Refresh including commit"].append((perf_counter() - start) * 1000)
        for label, sql in queries:
            start = perf_counter()
            rows = db.execute(sql, params).fetchall()
            times[label].append((perf_counter() - start) * 1000)
            if rows != expected:
                raise ValueError(f"{label} changed during the benchmark")
        queries.reverse()
    print("PASS: all five rows matched after each of seven timed refreshes.")
    for label, values in times.items():
        print(f"{label}: {median(values):.3f} ms median "
              f"(min {min(values):.3f}, max {max(values):.3f})")
    for label, query in queries:
        print(f"{label} plan")
        for row in db.execute("EXPLAIN QUERY PLAN " + query, params):
            print(" ", row[-1])


def run(database, shift, *, measure=False, export=False):
    source = database.resolve(strict=True)
    report = source.with_suffix(".stations.db")
    if report.is_symlink() or (report.exists() and report.samefile(source)):
        raise ValueError("Use a separate file for the reporting copy")
    params = {"shift": shift}
    with closing(sqlite3.connect(report, uri=True)) as db:
        # A neighbouring file with the expected name may belong to another tool.
        tables = {row[0] for row in db.execute(
            "SELECT name FROM main.sqlite_schema WHERE type = 'table' AND name NOT GLOB 'sqlite_*'"
        )}
        if tables - {"station_report"}:
            raise ValueError(f"{report.name} contains other tables. Choose a separate folder.")
        db.execute("ATTACH DATABASE ? AS pilot", (source.as_uri() + "?mode=ro",))
        rows = db.execute(LIVE, params).fetchall()
        if not rows:
            raise ValueError(f"Unknown shift: {shift}")
        db.execute(SCHEMA)
        refresh(db, params)
        verify(db, params, rows)
        if export:
            writer = csv.writer(sys.stdout, lineterminator="\n")
            writer.writerow(COLUMNS.split(", "))
            writer.writerows(db.execute(COPY, params))
            return
        print(f"{platform.system()} | Python {platform.python_version()} | SQLite {sqlite3.sqlite_version}")
        print(f"Shift: {shift} | Source: {source.name} ({source.stat().st_size:,} bytes) "
              f"| Copy: {report.name} ({report.stat().st_size:,} bytes)")
        print("Station       Finished  Waiting  Active  Arrivals  Avg wait (min)  Downtime (min)")
        for _, name, done, waiting, active, seconds, arrivals, downtime in rows:
            avg = f"{seconds / arrivals / 60:.2f}" if arrivals else "n/a"
            print(f"{name:12} {done:9} {waiting:8} {active:7} {arrivals:9} {avg:>15} {downtime / 60:15.1f}")
        print("PASS: live and stored rows match, including total wait in seconds.")
        if measure:
            benchmark(db, params, rows)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("database", type=Path, help="SQLite file from pilot.py load")
    parser.add_argument("--shift", default="pilot-01")
    mode = parser.add_mutually_exclusive_group()
    mode.add_argument("--benchmark", action="store_true", help="measure seven warm runs")
    mode.add_argument("--csv", action="store_true", help="write the verified rows to stdout as CSV")
    args = parser.parse_args()
    try:
        run(args.database, args.shift, measure=args.benchmark, export=args.csv)
    except (OSError, sqlite3.Error, ValueError) as exc:
        parser.exit(1, f"{exc}\n")
