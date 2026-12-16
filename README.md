# RheinWerk Components: Production Line Project (team repo)

HSBI Databases final project. The factory, specifications, and records are fictional. This repository brings together the team's shared code, evidence, and slides.

**The question:** can the existing line deliver 600 accepted aluminium housings per 450-minute shift? If not, which change should the team test first?

## The 250th Housing

**[Download the offline pitch](https://github.com/rheinwerk-dbs-team/rheinwerk-final-project/raw/refs/heads/main/presentation/fair/RheinWerk-Pitch.zip)** · [Preview the PDF](presentation/fair/The%20250th%20Housing.pdf) · [Read the story](docs/STORYLINE.md) · [Presenter playbook](docs/PRESENTATION-PLAYBOOK.md) · [Code and evidence](presentation/fair/README.md)

Extract the ZIP and open the HTML file in a browser. Use the arrow keys to advance and F for full screen. The nine-screen pitch shows how we cleared 250 housings and why we would test moving 15 seconds of setup work to deliver the remaining 350. Choose Evidence at the top of any screen for the supporting records. The table below refers to the [original 14-slide module outline](docs/MODULE-OUTLINE.md).

## Reproduce the integrated project

Start with the [walkthrough and six presenter guides](docs/review/README.md), [data dictionary](docs/review/data.md) or [setup and regression checklist](docs/review/verification.md). For the integrated scenario, use `presentation/fair/source/`. The baseline below has the original pilot data and quality views. The pitch adds the dispatch and planning records.

Open the extracted pitch, press **D** and download the completed SQLite snapshot. From the repository root, run the checker with Python 3.14 and the path to the downloaded file.

```sh
python docs/review/verify.py "/path/to/RheinWerk-pilot.sqlite"
```

The checker reads the export without modifying it. Add `--rebuild` with [DuckDB installed](presentation/fair/source/pilot/requirements-part-6.txt) to regenerate all 120 baseline shifts and 2,000 second-shift trials.

## Team

| Presenter | Part and module | Slides | Focus |
| --- | --- | --- | --- |
| [Mohamed Nassar](https://github.com/nassarrrrr) | [Part 1 · Module 1](docs/PROJECT-HUB.md#run-the-verified-baseline) | [1–2 and backup](presentation/part-1/Part1-deck.pdf) | Presents the pilot results. Added the Module 1 overview and generator slides and rebuilt the [presentation in PR #1](https://github.com/rheinwerk-dbs-team/rheinwerk-final-project/pull/1). |
| Lyon | [Part 2 · Module 2](docs/MODULE-02-TRACEABILITY.md) | 3–4 | Trace a prototype test, a rejected pilot part, and a part still in the queue |
| Mohamed | [Part 3 · Module 3](docs/PROJECT-HUB.md#module-3) | 5–6 | Bottleneck (226 waiting), benchmark and index |
| Gaber | [Part 4 · Module 4](docs/PROJECT-HUB.md#module-4) | 7–8 | Integrity demo, replay, action audit |
| Adam | [Part 5 · Module 5](docs/PROJECT-HUB.md#module-5) | 9–10 | Normalised records, reporting copy |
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
- Keep seed 42, shift length, release schedule and limits fixed for the baseline and the two original first-shift trials. Change one setting per trial.
- For the integrated second-shift comparison, keep the handoff fixed and reuse each future seed across all four setup transfers. Keep the quality limits fixed.
- Keep generated databases and downloaded SQLite snapshots out of Git. Recreate them from the scripts or pitch.

## How to contribute

1. Accept the invitation and clone the repo.
2. Create a branch for your part: `git checkout -b part-2-traces`.
3. Make small commits with clear messages.
4. Open a pull request into `main` and ask one teammate to review it.
5. Keep your slides and evidence in your part's folder, for example `part-2/`.

## Status

- Part 1: baseline generated, loaded and verified on Python 3.14.6.
- Part 2: the [Module 2 files](evidence/part-2) include the complete CSV results and links to the inputs, ER diagram, and [demo guide](docs/MODULE-02-TRACEABILITY.md).
- The [integrated review](docs/review/README.md) covers all seven module topics, including dispatch rollback, reporting consistency, historical analytics and capacity trials.
- The [original module outline](docs/MODULE-OUTLINE.md) describes separate first-shift proposals. The current [second-shift simulations](presentation/fair/evidence/capacity.csv) support a timed trial of a 15-second setup transfer. The physical time study and gauge validation remain open.
