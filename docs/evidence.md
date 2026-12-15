# RheinWerk evidence

## Part 5 · Station report

Adam Salman · [Rebuild and decisions](../evidence/part-5/README.md) · [SQL](../pilot/station_report.sql) · [Benchmark and plans](../evidence/part-5/benchmark.txt) · [Tests](../pilot/test_station_report.py)

For shift `pilot-01`, all five station rows matched after each of seven timed refreshes. The live read took 1.412 ms, the copy read 0.022 ms and the refresh including commit 5.252 ms (medians). The comparison measures the cost of precomputing the report. It uses different queries for the two reads.

## Integrity

The copy requires `arrivals = finished + waiting + active`. On a disposable copy, the following row claimed 599 arrivals for 600 accounted-for parts.

```sql
INSERT INTO station_report VALUES ('test', 'machining', 373, 226, 1, 3045114, 599, 840);
```

SQLite returned `CHECK constraint failed: arrivals = finished + waiting + active`. All five original rows remained. A second test interrupts the insert after the refresh deletes the old rows and checks that the transaction restores them. Run `python pilot/test_station_report.py -v` from the repository root.

## AI log

ChatGPT assisted with Part 5 code, tests, slides and documentation. These checks cover the changes from the initial benchmark to the team version.

| AI-assisted draft | Problem | Change | Verification |
| --- | --- | --- | --- |
| Temporary SQLite report | The report disappeared when the program exited, so Part 6 could not reuse it. | Keep a separate local reporting file and export its rows as CSV. | Two runs returned the same [five rows](../evidence/part-5/station-report.csv). The source file stayed byte-for-byte identical. |
| Equality checks using Python `assert` | Python skips assertions with `-O`. | Raise an explicit error on a mismatch. | Under `python -O`, comparing five stored rows with an empty expected result raised `ValueError`. |
| Automatic output filename | A test with a neighbouring database called `pilot.stations.db` added a table to that unrelated file. | Refuse a file containing other user tables. | The regression test now gets a clear error and verifies that the file is unchanged. |

## Size

Seed 42, after loading the [eight input CSVs](../evidence/part-1/pilot-data). The two SQLite files are rebuilt locally.

| File | Rows | Bytes |
| --- | ---: | ---: |
| `pilot.db` | 4,200 | 327,680 |
| `pilot.stations.db` | 5 | 8,192 |

The source contains 1 shift, 600 parts, 2,240 visits, 2 stops, 1 revision, 2 specifications, 603 specimens and 751 readings. The legacy inspection table is empty. The reporting copy adds storage and contains only the station totals.

## Parts 6 and 7 · Reporting history and controlled trials

Mahmoud Hussein · [Reporting demo](../evidence/part-6/README.md) · [Production demo](../evidence/part-7/README.md) · [Slides 11–14](../presentation/parts-6-7/Parts6-7-deck.pdf)

The seed-42 station report matches the Part 5 handoff. DuckDB read the Parquet files and returned the same rows and station totals as SQLite for both the pilot and the 120-shift simulated history.
[Benchmark and plans](../evidence/part-6/benchmark.txt)

The baseline report matches Part 1. Faster machining accepted 459 housings and left a gap of 141. Shorter stops accepted 298. [Trial settings, outputs and SQLite lookup](../evidence/part-7/README.md)

ChatGPT assisted with the scripts, comparisons and slides. Verification included replaying the baseline, checking matching input records and shared quality readings across trials, comparing both reporting engines on every timed round and rendering the four-slide PDF.
