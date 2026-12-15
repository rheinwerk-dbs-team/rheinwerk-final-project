"""Export the Part 5 station rows and benchmark the same history in both engines."""

import argparse
import csv
import io
import platform
import sqlite3
from contextlib import closing, redirect_stdout
from pathlib import Path
from statistics import median
from tempfile import TemporaryDirectory
from time import perf_counter_ns

import pilot
import station_report


FIELDS = station_report.COLUMNS.split(", ")
HANDOFF = Path(__file__).resolve().parents[1] / "evidence/part-5/station-report.csv"
READ_ROWS = f"SELECT {station_report.COLUMNS} FROM {{}} ORDER BY shift_id, station"
ROLLUP = """
    SELECT station, COUNT(*) AS shifts, SUM(finished) AS finished,
           SUM(waiting) AS waiting, SUM(active) AS active, SUM(wait_s) AS wait_s,
           SUM(arrivals) AS arrivals, SUM(downtime_s) AS downtime_s
    FROM {}
    GROUP BY station
    ORDER BY station
"""
GROUP_FIELDS = ("station", "shifts", *FIELDS[2:])
WARMUP_ROUNDS = 5
TIMED_ROUNDS = 21


def station_rows(database):
    """Use the Part 5 query against a read-only pilot database."""
    with closing(sqlite3.connect(":memory:", uri=True)) as connection:
        connection.execute("ATTACH DATABASE ? AS pilot", (database.resolve().as_uri() + "?mode=ro",))
        rows = connection.execute(station_report.LIVE, {"shift": "pilot-01"}).fetchall()
    if [row[1] for row in rows] != sorted(pilot.STATIONS):
        raise ValueError("Expected a complete Part 5 station report for pilot-01")
    return rows


def write_csv(path, columns, rows):
    with path.open("x", encoding="utf-8", newline="") as stream:
        writer = csv.writer(stream, lineterminator="\n")
        writer.writerow(columns)
        writer.writerows(rows)


def make_shift(seed):
    with TemporaryDirectory(prefix="rheinwerk-shift-") as directory, redirect_stdout(io.StringIO()):
        root = Path(directory)
        pilot.generate(root, seed)
        database = root / "pilot.db"
        pilot.load(root, database)
        return station_rows(database)


def verify_handoff(rows):
    with HANDOFF.open(encoding="utf-8", newline="") as stream:
        source = list(csv.reader(stream))
    actual = [FIELDS] + [[str(value) for value in row] for row in rows]
    if actual != source:
        raise ValueError("The rebuilt seed-42 station report differs from the Part 5 handoff")


def make_reporting_copy(database, rows):
    with closing(sqlite3.connect(database)) as connection, connection:
        connection.executescript(station_report.SCHEMA)
        connection.executemany("INSERT INTO station_report VALUES (?, ?, ?, ?, ?, ?, ?, ?)", rows)


def compare_engines(duckdb, database, parquet, label):
    with closing(sqlite3.connect(database.as_uri() + "?mode=ro", uri=True)) as sqlite, \
         closing(duckdb.connect(":memory:")) as duck:
        duck.execute("""
            CREATE TABLE staging (
                shift_id VARCHAR, station VARCHAR, finished BIGINT, waiting BIGINT,
                active BIGINT, wait_s BIGINT, arrivals BIGINT, downtime_s BIGINT
            )
        """)
        start = perf_counter_ns()
        sqlite_rows = sqlite.execute(READ_ROWS.format("station_report")).fetchall()
        # Send one batch so the export does not pay for a database call per row.
        duck.execute("""
            INSERT INTO staging
            SELECT unnest(?::VARCHAR[]), unnest(?::VARCHAR[]), unnest(?::BIGINT[]),
                   unnest(?::BIGINT[]), unnest(?::BIGINT[]), unnest(?::BIGINT[]),
                   unnest(?::BIGINT[]), unnest(?::BIGINT[])
        """, [list(column) for column in zip(*sqlite_rows, strict=True)])
        duck.execute("COPY staging TO (?) (FORMAT PARQUET, COMPRESSION ZSTD)", [str(parquet)])
        export_ms = (perf_counter_ns() - start) / 1e6

        parquet_rows = duck.execute(READ_ROWS.format("read_parquet(?)"), [str(parquet)]).fetchall()
        if sqlite_rows != parquet_rows:
            raise ValueError(f"{label} SQLite and Parquet rows differ")
        null_counts = [sum(row[index] is None for row in sqlite_rows) for index in range(len(FIELDS))]

        sqlite_query = ROLLUP.format("station_report")
        duck_query = ROLLUP.format("read_parquet(?)")
        expected = sqlite.execute(sqlite_query).fetchall()
        engines = (
            ("SQLite", sqlite, sqlite_query, ()),
            ("DuckDB", duck, duck_query, (str(parquet),)),
        )
        samples = []
        for iteration in range(WARMUP_ROUNDS + TIMED_ROUNDS):
            for name, connection, query, parameters in (engines if iteration % 2 == 0 else engines[::-1]):
                start = perf_counter_ns()
                result = connection.execute(query, parameters).fetchall()
                elapsed_ms = (perf_counter_ns() - start) / 1e6
                if result != expected:
                    raise ValueError(f"{label} {name} station totals differ")
                if iteration >= WARMUP_ROUNDS:
                    samples.append((label, iteration - WARMUP_ROUNDS + 1, name, elapsed_ms))

        shifts = len({row[0] for row in sqlite_rows})
        print(f"\n{label}: {shifts} shift(s), {len(sqlite_rows)} matching rows and {len(expected)} matching groups")
        print("Null counts by column:", ", ".join(f"{key}={value}" for key, value in zip(FIELDS, null_counts)))
        print(f"SQLite reporting copy: {database.stat().st_size:,} bytes")
        print(f"Parquet with Zstandard: {parquet.stat().st_size:,} bytes")
        print(f"Export (SQLite read, transfer and Parquet write): {export_ms:.3f} ms")
        medians = []
        for name, *_ in engines:
            times = [elapsed for _, _, engine, elapsed in samples if engine == name]
            medians.append(median(times))
            print(f"{name} group query: {medians[-1]:.3f} ms median ({min(times):.3f}–{max(times):.3f} ms)")
        print("SQLite plan")
        for row in sqlite.execute("EXPLAIN QUERY PLAN " + sqlite_query):
            print(" ", row[-1])
        print("DuckDB plan")
        print(duck.execute("EXPLAIN " + duck_query, [str(parquet)]).fetchone()[1])

    comparison = (label, shifts, len(sqlite_rows), database.stat().st_size, parquet.stat().st_size,
                  export_ms, *medians)
    groups = [(label, *row) for row in expected]
    return comparison, samples, groups


def run(output, shifts):
    import duckdb

    if shifts < 2:
        raise ValueError("Use at least two shifts for the history comparison")
    output = output.resolve()
    output.mkdir(parents=True, exist_ok=False)
    baseline = make_shift(42)
    verify_handoff(baseline)
    print(f"{platform.system()} {platform.machine()} | Python {platform.python_version()} | "
          f"SQLite {sqlite3.sqlite_version} | DuckDB {duckdb.__version__}")
    print("Both engines group the same flat station data and fetch every output row.")
    print(f"Per dataset: {WARMUP_ROUNDS} warm-up rounds, {TIMED_ROUNDS} timed rounds, alternating engine order.")
    print("The seed-42 rows match the Part 5 CSV exactly.")
    historical = []
    for index in range(shifts):
        rows = baseline if index == 0 else make_shift(42 + index)
        historical.extend((f"history-{index + 1:04d}", *row[1:]) for row in rows)
    print(f"Generated history uses seeds 42–{41 + shifts}, one unique shift ID per seed.")

    summaries, samples, groups = [], [], []
    with TemporaryDirectory(prefix="rheinwerk-reporting-") as directory:
        for label, rows in (("pilot", baseline), ("history", historical)):
            database = Path(directory) / f"{label}.db"
            make_reporting_copy(database, rows)
            parquet = output / f"station-{label}.parquet"
            summary, timings, totals = compare_engines(duckdb, database, parquet, label)
            summaries.append(summary)
            samples.extend(timings)
            groups.extend(totals)

    write_csv(output / "comparison.csv",
              ("dataset", "shifts", "rows", "sqlite_bytes", "parquet_bytes", "export_ms",
               "sqlite_median_ms", "duckdb_median_ms"), summaries)
    write_csv(output / "timing-samples.csv", ("dataset", "round", "engine", "milliseconds"), samples)
    write_csv(output / "station-totals.csv", ("dataset", *GROUP_FIELDS), groups)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("output", type=Path, help="new directory for Parquet files and evidence")
    parser.add_argument("--shifts", type=int, default=120, help="number of simulated shifts in the history")
    args = parser.parse_args()
    try:
        run(args.output, args.shifts)
    except ImportError as exc:
        parser.exit(1, f"{exc}. Install pilot/requirements-part-6.txt.\n")
    except (OSError, sqlite3.Error, ValueError) as exc:
        parser.exit(1, f"{exc}\n")
