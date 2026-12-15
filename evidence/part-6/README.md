# Part 6 · Parquet and DuckDB

Mahmoud Hussein · Module 6a · [Slides 11–12](../../presentation/parts-6-7/Parts6-7-deck.pdf)

## Run the demo

From the repository root with Python 3.14 and a fresh output directory:

```sh
python3.14 -m venv .venv
.venv/bin/python -m pip install -r pilot/requirements-part-6.txt
.venv/bin/python pilot/reporting_history.py my-pilot-part-6
```

The script rebuilds the five seed-42 rows with the [Part 5 SQLite query](../../pilot/station_report.sql) and checks them against [Adam's saved CSV](../part-5/station-report.csv). A row represents one shift and station. The eight columns are the two keys, counts of finished, waiting and active visits, total waiting seconds, arrivals and recorded downtime seconds. Total waiting includes time accrued through cutoff. When reporting an average across shifts, divide summed waiting seconds by summed arrivals.

The history repeats the same source query across 120 independent synthetic shifts with seeds 42 through 161 and gives each shift a unique ID. Each measurement uses the same rows in a SQLite reporting copy and a Zstandard-compressed Parquet file. The script compares the ordered rows, reports null counts and checks the same grouped station query in both engines.

## Read the evidence

- [Benchmark and query plans](benchmark.txt) give versions, file sizes and the measured timings.
- [Comparison](comparison.csv) and [raw timing samples](timing-samples.csv) cover the pilot and history. Each read fetches all grouped rows using an open connection. There are five warm-up rounds and 21 timed rounds per engine and dataset, with the read order alternating.
- [Station totals](station-totals.csv), [pilot export](station-pilot.parquet) and [history export](station-history.parquet) are the comparison inputs and outputs. The operational SQLite database is rebuilt from the generator.

Each dataset has one timed Parquet export from an already-built SQLite reporting copy. The timer covers reading those rows, transferring them into DuckDB and writing Parquet. The grouped read timings start after export, with both engines open. SQLite served the grouped query faster on both measured datasets. The Parquet files were smaller and can be exported when a portable reporting copy is needed.
