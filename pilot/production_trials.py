"""Reproduce the seed-42 baseline and compare two controlled machining trials."""

import argparse
import io
import json
import sqlite3
from contextlib import closing, redirect_stdout
from pathlib import Path
from tempfile import TemporaryDirectory

import pilot
from reporting_history import FIELDS, station_rows, write_csv


SEED = 42
SHORTER_STOPS = tuple((start, start + (end - start) // 2) for start, end in pilot.MACHINING_STOPS)
SCENARIOS = (
    ("baseline", 0, pilot.MACHINING_STOPS),
    ("faster-machining", 25, pilot.MACHINING_STOPS),
    ("shorter-stops", 0, SHORTER_STOPS),
)
SUMMARY_FIELDS = ("scenario", "released", "accepted", "rejected", "unfinished", "shortfall",
                  "tested", "inspection_failure_pct", "machining_waiting", "machining_downtime_s")
LOOKUP = "SELECT specimen_id, part_id, revision_id FROM specimen WHERE specimen_id = ?"
EXPECTED_REPORT = Path(__file__).resolve().parents[1] / "evidence/part-1/report-pilot-01.txt"


def run_scenario(directory, saved_seconds, stops):
    database = directory / "pilot.db"
    with redirect_stdout(io.StringIO()):
        pilot.generate(directory, SEED, machining_seconds_saved=saved_seconds, stops=stops)
        pilot.load(directory, database)

    stations = station_rows(database)
    machining = next(row for row in stations if row[1] == "machining")
    with closing(sqlite3.connect(database.as_uri() + "?mode=ro", uri=True)) as connection:
        shift_id, cutoff, target = connection.execute("SELECT shift_id, duration_s, target FROM shift").fetchone()
        released, packed, rejected, accepted, tested = pilot.production_counts(connection, shift_id, cutoff)
        inputs = (
            connection.execute("SELECT * FROM shift").fetchall(),
            connection.execute("SELECT * FROM part ORDER BY part_id").fetchall(),
            connection.execute("SELECT * FROM test_spec ORDER BY revision_id, test_code").fetchall(),
        )
        measurements = {(specimen, test): value for specimen, test, value in connection.execute(
            "SELECT specimen_id, test_code, value FROM test_measurement"
        )}
    unfinished = released - accepted - rejected
    if packed != accepted or accepted > tested - rejected or unfinished < 0:
        raise ValueError("Production counts do not reconcile with the acceptance rule")
    failure_rate = round(100 * rejected / tested, 3) if tested else None
    summary = (released, accepted, rejected, unfinished, target - accepted, tested, failure_rate,
               machining[FIELDS.index("waiting")], machining[FIELDS.index("downtime_s")])
    return database, summary, stations, inputs, measurements


def verify_baseline(database):
    with redirect_stdout(io.StringIO()) as report:
        pilot.report(database)
    if report.getvalue().strip() != EXPECTED_REPORT.read_text(encoding="utf-8").strip():
        raise ValueError("The seed-42 baseline differs from the saved Part 1 report")


def show_lookup(database):
    with closing(sqlite3.connect(database.as_uri() + "?mode=ro", uri=True)) as connection:
        parameters = ("pilot-0001",)
        row = connection.execute(LOOKUP, parameters).fetchone()
        if row != ("pilot-0001", 1, "housing-A"):
            raise ValueError("Unexpected baseline specimen lookup")
        print(LOOKUP)
        print(f"Parameter: {parameters[0]}")
        print(f"Result: {row}")
        for plan in connection.execute("EXPLAIN QUERY PLAN " + LOOKUP, parameters):
            print(plan[-1])
    pilot.trace(database, parameters[0])


def run(output):
    output = output.resolve()
    output.mkdir(parents=True, exist_ok=False)
    summaries, station_results, settings = [], [], []
    with TemporaryDirectory(prefix="rheinwerk-trials-") as directory:
        for name, saved_seconds, stops in SCENARIOS:
            database, summary, stations, inputs, measurements = run_scenario(
                Path(directory) / name, saved_seconds, stops
            )
            if name == "baseline":
                verify_baseline(database)
                reference_inputs, reference_measurements = inputs, measurements
                with redirect_stdout(io.StringIO()) as lookup:
                    show_lookup(database)
                (output / "lookup.txt").write_text(lookup.getvalue(), encoding="utf-8")
                print("The seed-42 report matches the checked-in Part 1 baseline.")
                print("\nSQLite specimen lookup")
                print(lookup.getvalue(), end="")
            else:
                shared_keys = reference_measurements.keys() & measurements.keys()
                if inputs != reference_inputs or any(
                    measurements[key] != reference_measurements[key] for key in shared_keys
                ):
                    raise ValueError(f"{name} changed a fixed input or measurement")
                print(f"\n{name}: fixed inputs and {len(shared_keys)} shared readings matched the baseline.")

            cycle = [seconds - saved_seconds for seconds in pilot.MACHINING_CYCLE_S]
            settings.append({"scenario": name, "seed": SEED, "cycle_s": cycle, "stops_s": stops})
            print(f"\n{name}: machining {cycle[0]}–{cycle[1]} s, stop windows {stops}")
            pilot.report(database)
            print(f"Inspection failures: {summary[2]}/{summary[5]} ({summary[6]:.1f}%)")
            summaries.append((name, *summary))
            station_results.extend((name, *row) for row in stations)

    write_csv(output / "trial-results.csv", SUMMARY_FIELDS, summaries)
    write_csv(output / "stations.csv", ("scenario", *FIELDS), station_results)
    (output / "settings.json").write_text(json.dumps(settings, indent=2) + "\n", encoding="utf-8")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("output", type=Path, help="new directory for trial evidence")
    args = parser.parse_args()
    try:
        run(args.output)
    except (OSError, sqlite3.Error, ValueError) as exc:
        parser.exit(1, f"{exc}\n")
