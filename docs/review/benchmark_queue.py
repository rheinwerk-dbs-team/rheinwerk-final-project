"""Measure the single-shift queue query on disposable copies of the integrated pilot."""

import csv
import platform
import sqlite3
import sys
import tempfile
from contextlib import closing
from pathlib import Path
from statistics import median
from time import perf_counter_ns

SOURCE = Path(__file__).resolve().parents[2] / "presentation" / "fair" / "source"
sys.path.insert(0, str(SOURCE / "pilot"))
import pilot

QUERY = """
SELECT station, COUNT(*) AS arrivals, COUNT(finished_s) AS finished,
       SUM(started_s IS NULL) AS waiting,
       SUM(started_s IS NOT NULL AND finished_s IS NULL) AS active
FROM operation GROUP BY station ORDER BY station
"""


def benchmark(original, indexed):
    print("Python", platform.python_version(), "SQLite", sqlite3.sqlite_version)
    for _, name, *_ in original.execute("PRAGMA index_list(operation)"):
        keys = [row[2] for row in original.execute("SELECT * FROM pragma_index_info(?)", (name,))]
        print("Existing index", name, keys)
    original.backup(indexed)
    indexed.execute("CREATE INDEX queue_cover ON operation(station, started_s, finished_s)")

    with (SOURCE / "evidence/part-5/station-report.csv").open(newline="", encoding="utf-8-sig") as f:
        expected = sorted((r["station"], int(r["arrivals"]), int(r["finished"]),
                           int(r["waiting"]), int(r["active"])) for r in csv.DictReader(f))
    if len(expected) != 5 or sum(r[1] for r in expected) != 2240:
        raise ValueError("Expected five stations and 2,240 visits")

    cases = [("Original", original, []), ("Candidate", indexed, [])]
    for label, db, _ in cases:
        db.execute("ANALYZE")
        print(label, "plan")
        for row in db.execute("EXPLAIN QUERY PLAN " + QUERY):
            print(" ", row[-1])

    # Alternate which query goes first, including during four untimed warm-ups.
    for i in range(44):
        for label, db, times in cases:
            start = perf_counter_ns()
            rows = db.execute(QUERY).fetchall()
            elapsed = perf_counter_ns() - start
            if rows != expected:
                raise ValueError(f"{label} disagrees with station-report.csv: {rows}")
            if i >= 4:
                times.append(elapsed / 1_000_000)
        cases.reverse()
    for label, _, times in cases:
        print(f"{label}: {median(times):.3f} ms median ({len(times)} timed reads)")
    print("All five rows matched on every read.")


def main():
    with tempfile.TemporaryDirectory() as folder:
        root = Path(folder)
        pilot.generate(root, 42)
        pilot.load(root, root / "pilot.db")
        with (
            closing(sqlite3.connect(root / "pilot.db")) as source,
            closing(sqlite3.connect(":memory:")) as original,
            closing(sqlite3.connect(":memory:")) as indexed,
        ):
            source.backup(original)
            benchmark(original, indexed)


if __name__ == "__main__":
    main()
