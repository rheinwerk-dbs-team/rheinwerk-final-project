"""Run from the repo root with python pilot/test_station_report.py -v."""

import csv
import io
import sqlite3
import tempfile
import unittest
from contextlib import closing, redirect_stdout
from pathlib import Path

import pilot
import station_report


class StationReportTest(unittest.TestCase):
    def setUp(self):
        temp = tempfile.TemporaryDirectory()
        self.addCleanup(temp.cleanup)
        data = Path(temp.name)
        self.source = data / "pilot.db"
        self.copy = data / "pilot.stations.db"
        with redirect_stdout(io.StringIO()):
            pilot.generate(data, 42)
            pilot.load(data, self.source)

    def export(self, shift="pilot-01"):
        output = io.StringIO()
        with redirect_stdout(output):
            station_report.run(self.source, shift, export=True)
        return list(csv.DictReader(io.StringIO(output.getvalue())))

    def test_seed_42_matches_team_report_and_preserves_input(self):
        before = self.source.read_bytes()
        rows = self.export()
        self.assertEqual(len(rows), len(pilot.STATIONS))
        self.assertEqual(rows, self.export())
        self.assertEqual(before, self.source.read_bytes())
        by_station = {row["station"]: row for row in rows}
        self.assertEqual(int(by_station["machining"]["wait_s"]), 3_045_114)
        self.assertEqual(int(by_station["machining"]["downtime_s"]), 14 * 60)
        self.assertEqual(sum(int(row["downtime_s"]) for row in rows), 14 * 60)
        reference = Path(__file__).resolve().parents[1] / "docs" / "expected-report-pilot-01.txt"
        for line in reference.read_text(encoding="utf-8").splitlines()[-5:]:
            name, finished, waiting, active, avg = line.split()
            row = by_station[name]
            self.assertEqual((row["finished"], row["waiting"], row["active"]),
                             (finished, waiting, active))
            self.assertEqual(f"{int(row['wait_s']) / int(row['arrivals']) / 60:.2f}", avg)

    def test_empty_station_and_wait_through_cutoff(self):
        # A tiny synthetic case in a disposable copy. One part waits for 90 s.
        with closing(sqlite3.connect(self.source)) as db, db:
            db.execute("DELETE FROM operation")
            db.execute("INSERT INTO operation VALUES (1, 'machining', 26910, NULL, NULL)")
        rows = {r["station"]: r for r in self.export()}
        self.assertEqual(len(rows), 5)
        self.assertEqual(rows["machining"]["wait_s"], "90")
        self.assertEqual(rows["machining"]["waiting"], "1")
        self.assertEqual(rows["packing"]["arrivals"], "0")

    def test_arrivals_must_balance(self):
        self.export()
        with closing(sqlite3.connect(self.copy)) as db:
            with self.assertRaisesRegex(sqlite3.IntegrityError, "CHECK constraint failed"):
                db.execute("""INSERT INTO station_report VALUES
                              ('test', 'machining', 373, 226, 1, 3045114, 599, 840)""")

    def test_refresh_is_scoped_to_one_shift(self):
        baseline = self.export()
        with closing(sqlite3.connect(self.source)) as db, db:
            db.execute("INSERT INTO shift VALUES ('second', 1800, 1, 1, 'synthetic')")
            db.execute("INSERT INTO part VALUES (601, 'second', 0)")
            db.execute("INSERT INTO operation VALUES (601, 'machining', 10, 40, 100)")
            db.execute("INSERT INTO downtime VALUES (3, 'second', 'machining', 10, 40, 'test')")
        rows = self.export("second")
        self.assertEqual(len(rows), 5)
        machining = next(row for row in rows if row["station"] == "machining")
        self.assertEqual((machining["wait_s"], machining["downtime_s"]), ("30", "30"))
        with closing(sqlite3.connect(self.copy)) as db:
            db.row_factory = sqlite3.Row
            previous = db.execute(station_report.COPY, {"shift": "pilot-01"})
            self.assertEqual([{k: str(r[k]) for k in r.keys()} for r in previous], baseline)

    def test_unrelated_database_is_untouched(self):
        with closing(sqlite3.connect(self.copy)) as db:
            db.execute("CREATE TABLE other_data(id INTEGER PRIMARY KEY)")
        before = self.copy.read_bytes()
        with self.assertRaisesRegex(ValueError, "contains other tables"):
            self.export()
        self.assertEqual(before, self.copy.read_bytes())

    def test_failed_refresh_leaves_previous_rows_intact(self):
        self.export()
        with closing(sqlite3.connect(self.copy)) as db:
            before = db.execute("SELECT * FROM station_report ORDER BY station").fetchall()
            db.execute("""CREATE TRIGGER stop_refresh BEFORE INSERT ON station_report
                          BEGIN SELECT RAISE(ABORT, 'test interruption'); END""")
            with self.assertRaisesRegex(sqlite3.IntegrityError, "test interruption"):
                self.export()
            with self.assertRaisesRegex(ValueError, "Unknown shift"):
                self.export("missing")
            self.assertEqual(before, db.execute("SELECT * FROM station_report ORDER BY station").fetchall())


if __name__ == "__main__":
    unittest.main()
