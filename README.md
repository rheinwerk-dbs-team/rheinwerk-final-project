# RheinWerk Components — The 250th Housing

**[Open the interactive presentation](https://rheinwerk-dbs-team.github.io/rheinwerk-final-project/)** · Runs in your browser with no download.

HSBI Databases · Final project · Simulated production and quality records

A customer needs 250 aluminium housings immediately and 350 more from the same line. The pilot packed 293, but a failed gauge check left just 249 cleared. An independent measurement cleared the 250th. The next decision is whether to move 15 seconds of setup work to preparation during a second staffed shift.

## [Final presentation — The 250th Housing](presentation/README.md)

[HTML source](presentation/fair/The%20250th%20Housing.html) · [Offline ZIP](presentation/fair/RheinWerk-Pitch.zip) · [PDF backup](presentation/fair/The%20250th%20Housing.pdf) · [Story](docs/STORYLINE.md) · [Presenter playbook](docs/PRESENTATION-PLAYBOOK.md)

## Modules

| Module | Focus | Owner | Notes and evidence | Reflection |
| --- | --- | --- | --- | --- |
| 1 | Synthetic data and SQLite | Mohamed Nassar | [Module 1](Module01/README.md) | [Reflection 1](Reflections/ref1.md) |
| 2 | Traceability and quality | Lyon | [Module 2](Module02/README.md) | [Reflection 2](Reflections/ref2.md) |
| 3 | Priority, queues and query plans | Mohamed | [Module 3](Module03/README.md) | [Reflection 3](Reflections/ref3.md) |
| 4 | Integrity, transactions and action history | Gaber | [Module 4](Module04/README.md) | [Reflection 4](Reflections/ref4.md) |
| 5 | Normalization and reporting | Adam | [Module 5](Module05/README.md) | [Reflection 5](Reflections/ref5.md) |
| 6a | DuckDB and Parquet history | Mahmoud | [Module 6a](Module06a/README.md) | [Reflection 6a](Reflections/ref6a.md) |
| 6b | Storage decisions and recovery trials | Mahmoud | [Module 6b](Module06b/README.md) | [Reflection 6b](Reflections/ref6b.md) |

Each learning goal links to a task and its evidence. The reflections summarize project findings. Individual portfolios should describe each person’s own work and learning.

## Setup

For the offline demo, extract the pitch ZIP and open the HTML file. Press **D** for Database and choose **Download .sqlite**. This snapshot includes the quality incident, the rechecks, the manifest and the simulated trials. Press **E** on a pitch screen to inspect evidence. Press **Esc** to return.

For the code, use Python 3.14 from the repository root. Replace `python` with `py -3.14` if needed on Windows. The baseline uses the standard library. Choose a new directory if `my-pilot` already exists.

```powershell
python pilot/pilot.py generate my-pilot --seed 42
python pilot/pilot.py load my-pilot my-pilot/pilot.db
python pilot/pilot.py report my-pilot/pilot.db
python pilot/pilot.py trace my-pilot/pilot.db pilot-0600
```

## Verification

Point `$snapshot` at the downloaded database. The baseline file above contains only production and quality records. The full verification needs the pitch export.

```powershell
$snapshot = Join-Path $HOME 'Downloads/RheinWerk-pilot.sqlite'
python verify.py "$snapshot"
python -m pip install -r pilot/requirements-part-6.txt
python verify.py "$snapshot" --rebuild
```

[Recorded results](docs/module-checks.txt) · [Verification guide](docs/review/verification.md) · [Architecture](docs/review/README.md) · [Data dictionary](docs/review/data.md) · [ER diagram](docs/media/module-02-erd.png)

The quick run checks seven SQL results, all three trace exports, single-shift experiments, dispatch and reporting tests. The rebuild adds the 120-shift history and 2,000 recovery scenarios. Both use temporary databases. The exported snapshot is opened read-only.

## Project decisions

Python generates the CSV records. SQLite stores operational events and enforces scan eligibility. The offline HTML, CSS and JavaScript use SQL.js for local queries. DuckDB checks Parquet history during the build. [Implementation and dependencies](presentation/fair/README.md) · [Benchmark evidence](docs/evidence.md)

Only the simulated first 250 are clear. A real time study, gauge verification and approval of staffing and supply are still needed for the second pickup. The [additional sign-off and audit controls](Module04/actions.sql) run in the technical tests. The presentation remains the reviewed version.

## Team and documentation

Gaber owns the customer decision and Nassar presents operations. Lyon checks quality, Mohamed analyzes the queue, Adam maintains reporting and Mahmoud evaluates storage and capacity. [Contributions and version history](docs/INTEGRATION.md) · [Project hub](docs/PROJECT-HUB.md) · [Original module outline](docs/MODULE-OUTLINE.md)

AI tools assisted with scenario design, code, documentation, tests, module integration and presentation design. The linked inputs and verification commands let the team inspect the results independently.
