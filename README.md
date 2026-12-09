# RheinWerk Components: Production Line Project (team repo)

HSBI Databases final project. A synthetic simulation: all company details, specifications and records are fictional.

**The question:** can the existing line deliver 600 accepted aluminium housings per 450-minute shift? If not, which change should the team test first?

## Team

| Member | Part | Slides | Focus |
| --- | --- | --- | --- |
| @TODO-member-1 | Part 1 | 1–2 (+ backup) | Target, pilot generation, SQLite load, the 293 of 600 result |
| @TODO-member-2 | Part 2 | 3–4 | Traces: proto-02, pilot-0001, pilot-0600 |
| @TODO-member-3 | Part 3 | 5–6 | Bottleneck (226 waiting), benchmark and index |
| @TODO-member-4 | Part 4 | 7–8 | Integrity demo, replay, action audit |
| @TODO-member-5 | Part 5 | 9–10 | Normalised records, reporting copy |
| @TODO-member-6 | Parts 6–7 | 11–14 | Parquet and DuckDB, storage choice, trial comparison and decision |

Replace the placeholders with GitHub usernames once everyone has joined. Contribution statements go in `docs/contributions.md`, and each member names their own part.

## Run the baseline (Python 3.14, standard library only)

    python pilot/pilot.py generate my-pilot --seed 42
    python pilot/pilot.py load my-pilot my-pilot/pilot.db
    python pilot/pilot.py report my-pilot/pilot.db
    python pilot/pilot.py trace my-pilot/pilot.db pilot-0001

Expected output: `docs/expected-report-pilot-01.txt`. Verified on Python 3.14.6 (`docs/run-report-py314.txt`).

## Shared rules

- Accepted = passes all required tests and finishes packing by the cutoff.
- Limits are inclusive: width 49,900–50,100 µm, fit clearance 80–160 µm (revision housing-A).
- Prototype specimens are kept out of production counts.
- Keep seed 42, shift length, release schedule and limits fixed for the baseline and both trials. Change one setting per trial.
- Never commit `*.db` files. Rebuild them from the scripts.

## How to contribute

1. Accept the invitation and clone the repo.
2. Create a branch for your part: `git checkout -b part-2-traces`.
3. Make small commits with clear messages.
4. Open a pull request into `main` and ask one teammate to review it.
5. Keep your slides and evidence in your part's folder, for example `part-2/`.

## Status

- Part 1: baseline generated, loaded and verified on Python 3.14.6.
- Parts 2–7: not started in this repo.
- Trials (faster machining, fixture change): not run yet.
