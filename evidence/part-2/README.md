# Module 2 — Traceability files

These are the complete exports for the simulated `pilot-01` shift with seed 42. The dataset includes 600 pilot housings and three prototype specimens. [Step-by-step demo](../../docs/MODULE-02-TRACEABILITY.md#run-the-demo) · [ER diagram for slide 3](../../docs/media/module-02-erd.png)

## Full results

| File | Rows | What each row shows |
| --- | ---: | --- |
| [specimen_results.csv](results/specimen_results.csv) | 603 | A specimen's overall test outcome and, for pilot housings, its production status at cutoff. |
| [test_results.csv](results/test_results.csv) | 1,206 | One required test for one specimen, including the limits and the reading if available. There are 751 readings and 455 pending tests. |
| [station_history.csv](results/station_history.csv) | 2,240 | A pilot housing's visit to one station, with its specimen ID, timestamps, and status at cutoff. |

To demonstrate the links, find `pilot-0001` in the test results. Its fit reading was 183 µm and the maximum was 160 µm. Find `pilot-0600` next. Its tests are pending, and its station history shows that it was still waiting at machining.

## Inputs and code

The exports use the same eight CSVs as Module 1. [All raw inputs](../part-1/pilot-data) · [Test limits](../part-1/pilot-data/test_spec.csv) · [Original measurements](../part-1/pilot-data/test_measurement.csv)

[Python generator and trace command](../../pilot/pilot.py) · [Production schema](../../pilot/schema.sql) · [Quality schema and views](../../pilot/quality.sql) · [Integrity audit](../../pilot/traceability-audit.sql) · [Full CSV export](export.sql)

## Rebuild the exports

From the repo root, [build the seed 42 database](../../docs/MODULE-02-TRACEABILITY.md#1-build-the-pilot-database), then run the [export command](../../docs/MODULE-02-TRACEABILITY.md#export-all-specimens). The generated SQLite database and fresh exports are saved under `my-pilot-module-2/`.
