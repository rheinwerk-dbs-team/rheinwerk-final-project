# RheinWerk Components: Production Line Project (team repo)

HSBI Databases final project. The factory, specifications, and records are fictional. This repository brings together the team's shared code, evidence, and slides.

**The question:** can the existing line deliver 600 accepted aluminium housings per 450-minute shift? If not, which change should the team test first?

[Read the full project storyline and the 14 slide titles](docs/STORYLINE.md).

## Team

| Presenter | Part and module | Slides | Focus |
| --- | --- | --- | --- |
| [Mohamed Nassar](https://github.com/nassarrrrr) | [Part 1 · Module 1](docs/PROJECT-HUB.md#run-the-verified-baseline) | [1–2 and backup](presentation/part-1/Part1-deck.pdf) | Presents the pilot results. Added the Module 1 overview and generator slides and rebuilt the [presentation in PR #1](https://github.com/rheinwerk-dbs-team/rheinwerk-final-project/pull/1). |
| Lyon | [Part 2 · Module 2](docs/MODULE-02-TRACEABILITY.md) | 3–4 | Trace a prototype test, a rejected pilot part, and a part still in the queue |
| Mohamed | [Part 3 · Module 3](docs/PROJECT-HUB.md#module-3) | 5–6 | Bottleneck (226 waiting), benchmark and index |
| Gaber | [Part 4 · Module 4](docs/PROJECT-HUB.md#module-4) | 7–8 | Integrity demo, replay, action audit |
| Adam Salman | [Part 5 · Module 5](evidence/part-5/README.md) | [9–10](presentation/part-5/Part5-deck.pdf) | Database engineer. Built and tested the live station query and reporting copy. |
| Mahmoud | [Part 6 · Module 6a](docs/PROJECT-HUB.md#module-6a)<br>[Part 7 · Module 6b](docs/PROJECT-HUB.md#module-6b) | 11–14 | Parquet and DuckDB, storage choice, trial comparison and decision |

## Run the baseline (Python 3.14, standard library only)

    python pilot/pilot.py generate my-pilot --seed 42
    python pilot/pilot.py load my-pilot my-pilot/pilot.db
    python pilot/pilot.py report my-pilot/pilot.db
    python pilot/pilot.py trace my-pilot/pilot.db pilot-0001

The baseline produced 293 accepted parts out of 600 and 226 still waiting at machining. [Expected output](docs/expected-report-pilot-01.txt) · [Teammate's Python 3.14.6 run](docs/run-report-py314.txt).

## Part 1 work

- [Project hub and baseline definitions](docs/PROJECT-HUB.md)
- [Input CSVs and executed reports](evidence/part-1)
- [Replay and reproducibility checks](evidence/part-1/proof)
- [Screenshots](evidence/part-1/screenshots)
- [Presentation PDF and slide source](presentation/part-1)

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
- Part 2: the [Module 2 files](evidence/part-2) include the complete CSV results and links to the inputs, ER diagram, and [demo guide](docs/MODULE-02-TRACEABILITY.md).
- Part 5: [reporting evidence](docs/evidence.md) compares the live query with a local, reusable five-row summary in `my-pilot/pilot.stations.db`. [Run the comparison](evidence/part-5/README.md#run-the-comparison).
- Parts 3 and 4: see the [presenter guides](docs/PROJECT-HUB.md#module-3).
- Parts 6 and 7: [reporting benchmark](evidence/part-6), [trial results and demo](evidence/part-7), and [slides 11–14](presentation/parts-6-7/Parts6-7-deck.pdf). The faster-machining simulation accepted 459 housings, 141 short of the target.
