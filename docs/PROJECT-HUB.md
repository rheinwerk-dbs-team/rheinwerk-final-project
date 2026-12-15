# RheinWerk Components: Project Hub

This is the shared project hub. Each member can link to it from their own portfolio and describe their contribution. The project uses fictional company details, specifications, and records.

## The question

RheinWerk needs 600 accepted aluminium housings per 450-minute shift on its existing line. Which change should the team test first, and does it reach 600?

[Read the full storyline, from the contract through the production decision](STORYLINE.md).

## Shared code

- [Pilot generator, loader and report](../pilot/pilot.py)
- [Production schema](../pilot/schema.sql) and [quality views](../pilot/quality.sql)

## Run the verified baseline

Run from the repo root with Python 3.14 (the standard library is enough):

```
python pilot/pilot.py generate my-pilot --seed 42
python pilot/pilot.py load my-pilot my-pilot/pilot.db
python pilot/pilot.py report my-pilot/pilot.db
python pilot/pilot.py trace my-pilot/pilot.db proto-02
python pilot/pilot.py trace my-pilot/pilot.db pilot-0001
```

## Verified baseline (seed 42, shift pilot-01)

These numbers came from running the code above. They were checked on Python 3.13.

| Measure | Value |
| --- | --- |
| Released | 600 |
| Accepted (passed tests and packed by cutoff) | 293 |
| Rejected (failed inspection) | 79 |
| Unfinished at cutoff | 228 |
| Shortfall against 600 | 307 |
| Parts waiting at machining | 226 (plus 1 in process) |
| Average machining wait | 84.59 min |
| Machining downtime | 14.0 min |
| Inspection failure rate | 79 / 373 = 21.2% |

Check: 293 + 79 + 228 = 600.

## Rules that everyone uses

- A part is accepted only if it passes all required tests and finishes packing by the cutoff.
- Limits are inclusive: width 49,900 to 50,100 µm, fit clearance 80 to 160 µm (revision housing-A).
- Prototype specimens are kept out of the production counts.

## Presenters

| Presenter | Part and module | Slides | Focus |
| --- | --- | --- | --- |
| Nassar | [Part 1 · Module 1](#run-the-verified-baseline) | 1–2 | Target, pilot generation, the 293 of 600 result |
| Lyon | [Part 2 · Module 2](MODULE-02-TRACEABILITY.md) | 3–4 | Trace a prototype test, a rejected pilot part, and a part still in the queue |
| Mohamed | [Part 3 · Module 3](#module-3) | 5–6 | Bottleneck (226 waiting), benchmark and index |
| Gaber | [Part 4 · Module 4](#module-4) | 7–8 | Integrity demo, replay, action audit |
| Adam | [Part 5 · Module 5](#module-5) | 9–10 | Normalised records, reporting copy |
| Mahmoud | [Part 6 · Module 6a](#module-6a)<br>[Part 7 · Module 6b](#module-6b) | 11–14 | Parquet and DuckDB, storage choice, trial comparison and decision |

## Module 3

**Mohamed · Slides 5–6.** Start with Lyon's example of a part waiting at machining, then use the station report to show all 226 queued parts. For the index demo, use the same station query and data in SQLite with and without the candidate index. Save both query plans, measured timings, and a check that the results match. [Baseline station report](../evidence/part-1/report-pilot-01.txt)

## Module 4

**Gaber · Slides 7–8.** Load the same pilot twice to show that replay adds no rows. Use a disposable database for a rejected batch and check that its earlier writes rolled back. Show how an improvement action's status changes are recorded in its history when the action-tracking demo is ready. [Saved baseline replay](../evidence/part-1/proof/replay.txt)

## Module 5

**Adam · Slides 9–10.** Use the [ER diagram](media/module-02-erd.png) to show how the operating data separates parts, station visits, specifications, and readings. Build a reporting copy with one row per shift and station. Compare its results with the live query, then measure query and refresh time. [Production schema](../pilot/schema.sql) · [Quality schema](../pilot/quality.sql)

[Slides 9–10](../presentation/part-5/Part5-deck.pdf) · [Rebuild and timings](../evidence/part-5/README.md) · [Five verified station rows for Part 6](../evidence/part-5/station-report.csv)

## Module 6a

**Mahmoud · Slides 11–12.** Export the same history used in Module 5 to Parquet. Check that the SQLite and DuckDB versions of the historical query return the same results. Record file sizes and query timings, with export time measured separately. [Module 5 reporting rows](#module-5)

[Run the benchmark](../evidence/part-6/README.md) · [Measured results and plans](../evidence/part-6/benchmark.txt) · [Slides 11–14](../presentation/parts-6-7/Parts6-7-deck.pdf)

## Module 6b

**Mahmoud · Slides 13–14.** Use a part lookup to explain SQLite's role in the pilot. Use the Module 6a benchmarks to assess whether a Parquet reporting copy is worth keeping. Compare the faster-machining and shorter-stop trials against seed 42, then report the change to test next and any remaining gap to 600. [Trial plan and decision criteria](STORYLINE.md#test-the-changes-and-reach-a-decision)

[Run the lookup and trials](../evidence/part-7/README.md) · [Saved demo output](../evidence/part-7/demo.txt) · [Speaker notes](../presentation/parts-6-7/speaker-notes.md)
