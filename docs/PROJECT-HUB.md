# RheinWerk Components: Project Hub

This file lives in each member's portfolio. It points to the shared project and records the verified baseline. The project is a synthetic simulation. All company details, specifications and records are fictional.

## The question

RheinWerk needs 600 accepted aluminium housings per 450-minute shift on its existing line. Which change should the team test first, and does it reach 600?

## Shared code

- Pilot generator, loader and report: `FinalProject/pilot/pilot.py` (in the team's portfolio repo, `Gaber259/portifolio`)
- Schema and test views: `FinalProject/pilot/schema.sql`, `FinalProject/pilot/quality.sql`

## Run the verified baseline

Run from the repo root with Python 3.14 (the standard library is enough):

```
python FinalProject/pilot/pilot.py generate my-pilot --seed 42
python FinalProject/pilot/pilot.py load my-pilot my-pilot/pilot.db
python FinalProject/pilot/pilot.py report my-pilot/pilot.db
python FinalProject/pilot/pilot.py trace my-pilot/pilot.db proto-02
python FinalProject/pilot/pilot.py trace my-pilot/pilot.db pilot-0001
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

| Member | Part | Slides | Focus |
| --- | --- | --- | --- |
| 1 | Part 1 | 1–2 | Target, pilot generation, the 293 of 600 result |
| 2 | Part 2 | 3–4 | Traces: proto-02 (fit fail), pilot-0001, pilot-0600 |
| 3 | Part 3 | 5–6 | Bottleneck (226 waiting), benchmark and index |
| 4 | Part 4 | 7–8 | Integrity demo, replay, action audit |
| 5 | Part 5 | 9–10 | Normalised records, reporting copy |
| 6 | Parts 6–7 | 11–14 | Parquet and DuckDB, storage choice, trial comparison and decision |

## Still open

- The two intervention trials (faster machining, and one fixture change). These are not run yet.
- The final decision, and the gap to 600 under the best trial.
