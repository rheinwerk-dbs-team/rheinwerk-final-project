import sqlite3
import subprocess
import sys
import unittest
from pathlib import Path
from tempfile import TemporaryDirectory

from bottleneck import INDEX, history, report

ROOT = Path(__file__).resolve().parents[1]


class PilotIntegrationTests(unittest.TestCase):
    def test_report_on_shared_csvs_is_read_only(self):
        with TemporaryDirectory() as folder:
            db = Path(folder) / "pilot.db"
            subprocess.run([sys.executable, ROOT / "pilot/pilot.py", "load",
                            ROOT / "evidence/part-1/pilot-data", db],
                           check=True, stdout=subprocess.DEVNULL)
            before = db.read_bytes()
            command = [sys.executable, ROOT / "pilot/bottleneck.py", "report", db]
            result = subprocess.run([*command, "pilot-01"], check=True, capture_output=True, text=True)
            expected = (ROOT / "evidence/part-3/report.txt").read_text(encoding="utf-8")
            self.assertEqual(result.stdout, expected)
            for key, message in [("", "Enter a shift ID"), ("missing", "Unknown shift ID")]:
                result = subprocess.run([*command, key], capture_output=True, text=True)
                self.assertEqual(result.returncode, 2)
                self.assertIn(message, result.stderr)
            self.assertEqual(db.read_bytes(), before)


class StationTests(unittest.TestCase):
    def setUp(self):
        self.db = sqlite3.connect(":memory:")
        self.addCleanup(self.db.close)
        self.db.execute("PRAGMA foreign_keys=ON")
        history(self.db, 2)

    def test_seed_42(self):
        path = ROOT / "evidence/part-1/report-pilot-01.txt"
        expected = []
        for line in path.read_text(encoding="utf-8").splitlines()[-5:]:
            name, done, waiting, active, wait = line.split()
            expected.append((name, int(done), int(waiting), int(active),
                             float(wait), 14 if name == "machining" else 0))
        self.assertEqual(report(self.db, "pilot-01"), expected)
        self.db.execute(INDEX)
        self.assertEqual(report(self.db, "pilot-01"), expected)

    def test_hand_calculation(self):
        self.db.execute("INSERT INTO shift VALUES ('tiny',600,3,1,'synthetic')")
        for n in range(2001, 2004):
            self.db.execute("INSERT INTO part VALUES (?,'tiny',0)", (n,))
        self.db.executemany("INSERT INTO operation VALUES (?,'machining',?,?,?)",
                            [(2001, 0, 60, 180), (2002, 120, 300, None),
                             (2003, 420, None, None)])
        self.db.executemany("INSERT INTO downtime VALUES (NULL,'tiny','machining',?,?,'stop')",
                            [(0, 60), (180, 300)])
        rows = report(self.db, "tiny")
        # Wait = (60 + 180 + 180) / 3 = 140 seconds. Stops = 180 seconds.
        self.assertEqual(rows[1], ("machining", 1, 1, 1, 2.33, 3))
        self.assertEqual(rows[0], ("preparation", 0, 0, 0, 0, 0))

    def test_shift_input(self):
        for key in ("", "  "):
            with self.assertRaisesRegex(ValueError, "Enter a shift ID"):
                report(self.db, key)
        for key in ("missing", "pilot-01' OR 1=1 --"):
            with self.assertRaisesRegex(ValueError, "Unknown shift ID"):
                report(self.db, key)
        self.assertEqual(len(report(self.db, "pilot-02")), 5)
