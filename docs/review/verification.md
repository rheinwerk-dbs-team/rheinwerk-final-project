# Reproduce the review

[Walkthrough](README.md) · [Data dictionary](data.md) · [Evidence and build instructions](../../presentation/fair/README.md)

## Open the demo first

Use a checkout containing this guide. Open [The 250th Housing.html](../../presentation/fair/The%20250th%20Housing.html) locally or extract [RheinWerk-Pitch.zip](../../presentation/fair/RheinWerk-Pitch.zip) first. The [PDF](../../presentation/fair/The%20250th%20Housing.pdf) is a static backup. The HTML, PDF and saved CSVs need no Python installation.

1. Press **D** and trace 0329, 0326, 0600 and proto-02. Browse `manifest` and filter for 0326. Expect no match.
2. Select **Download .sqlite**. Save the file as `RheinWerk-pilot.sqlite` outside the repository. This is the completed nine-screen snapshot. The baseline and the separate full demo have different state.
3. Press **Escape** to return. Use arrows to change screens and **E** to inspect the evidence. The browser has a lookup and table browser. To run your own SQL, open the export read-only as shown below.

## Windows PowerShell

From the checkout root, use Python 3.14 with SQLite support. Each run gets a new directory. No environment activation is needed. Change the download path if necessary.

```powershell
$run = Join-Path $env:TEMP ("rheinwerk-" + [guid]::NewGuid().ToString())
New-Item -ItemType Directory -Path $run | Out-Null
$src = (Resolve-Path .\presentation\fair\source\pilot).Path
$snapshot = Join-Path $HOME "Downloads\RheinWerk-pilot.sqlite"
py -3.14 -m venv "$run\venv"
$python = "$run\venv\Scripts\python.exe"
$db = "$run\pilot.db"
& $python "$src\pilot.py" generate "$run\inputs" --seed 42
& $python "$src\pilot.py" load "$run\inputs" $db
& $python "$src\pilot.py" load "$run\inputs" $db
& $python "$src\pilot.py" report $db
& $python "$src\pilot.py" trace $db pilot-0600
& $python "$src\test_station_report.py" -v
& $python docs/review/verify.py $snapshot
```

[verify.py](verify.py) opens the snapshot with `mode=ro`. It regenerates and replays seed 42 in a temporary directory, compares the eight source tables, five report rows and saved CSV evidence, then checks dispatch, history and the plan. [Dispatch write tests](check_dispatch.py) use a separate in-memory copy. For a manual read-only query, use the standard library from the same shell.

```powershell
@'
import sqlite3, sys
from contextlib import closing
from pathlib import Path
uri = Path(sys.argv[1]).resolve().as_uri() + "?mode=ro"
with closing(sqlite3.connect(uri, uri=True)) as db:
    sql = "SELECT status, COUNT(*) FROM recheck_priority GROUP BY status"
    print(db.execute(sql).fetchall())
'@ | & $python - $snapshot
```

Expect one eligible, one failed recheck and 42 holds. Substitute another SELECT from a guide to examine the corresponding example.

### Optional analytics and timings

```powershell
& $python -m pip install -r "$src\requirements-part-6.txt"
& $python docs/review/verify.py $snapshot --rebuild
& $python docs/review/benchmark_queue.py
& $python "$src\station_report.py" $db --benchmark
```

The pinned [DuckDB dependency](../../presentation/fair/source/pilot/requirements-part-6.txt) enables a fresh comparison of all 600 historical rows against both the saved and regenerated Parquet. The rebuild also runs the capacity model and compares every trial, example finish and proposed row. Benchmark times will vary.

### Linux or macOS

Run from the checkout root with Python 3.14. Set the snapshot path to your export. The final two commands are optional.

```sh
run=$(mktemp -d)
python3.14 -m venv "$run/venv"
python="$run/venv/bin/python"
snapshot="$HOME/Downloads/RheinWerk-pilot.sqlite"
"$python" presentation/fair/source/pilot/test_station_report.py -v
"$python" docs/review/verify.py "$snapshot"
"$python" -m pip install -r presentation/fair/source/pilot/requirements-part-6.txt
"$python" docs/review/verify.py "$snapshot" --rebuild
```

### Where files are written

- `generate` refuses to overwrite the input files. `load` creates a database or verifies an identical import. Use a fresh path for a different pilot. `report` and `trace` read only.
- `station_report.py` refreshes the selected shift in a neighboring `.stations.db`. `reporting_history.py` needs a new output directory. Running `capacity.py` directly **overwrites** its CSVs in the current directory. Use [Mahmoud’s scratch procedure](06-mahmoud.md) or the verifier.
- To rebuild the HTML itself, copy the complete `presentation/fair` folder into a scratch directory. From that copy run `python source/build.py` then `python source/simple.py` in the environment with DuckDB. They replace `evidence/Full demo.html` and `The 250th Housing.html` respectively. The ZIP, PDF and evidence CSVs are separate files. The [browser test](../../presentation/fair/source/simple-test.cjs) writes screenshots under its working directory and can save the export to the path in `CHECK_EXPORT`.

## Regression checklist and failure diagnosis

These checks passed in the reviewed simulation. Repeat them whenever the input, schema, application or model changes.

| Check | Expected evidence | If it differs |
|---|---|---|
| Generate, import, replay | [Eight inputs](../../evidence/part-1/pilot-data), 600 parts, 603 specimens, 751 readings. Zero FK errors and no new rows on replay. | Check seed, header, format and previous database. Try a [malformed copy](01-nassar.md). |
| Cutoff and phase | [Report](../../presentation/fair/source/evidence/part-1/report-pilot-01.txt) gives 293 + 79 + 228. Three prototypes excluded. | Trace 373, 374 and 600. Check phase, packing finish and seconds. |
| Exposure | [52 inspections](../../presentation/fair/evidence/quality-window.csv) split into 7 failed, 1 still packing, 44 packed passes. | Use original fit time in (23400, 27000]. Preserve missing packing visits. |
| Ranking and independent tests | [44 ranks](../../presentation/fair/evidence/recheck-priority.csv). 0329 clears at 84, 0326 fails at 165, 42 held. | Check the original margins, time tie-break, limits and approval. |
| Scan and rollback | [250 exact IDs](../../presentation/fair/evidence/first-250.csv), zero ineligible. A rejected substitution temporarily leaves 249. | Check the trigger, explicit rollback and current eligibility. Compare every ID. |
| Queue and refresh | [Five rows](../../presentation/fair/source/evidence/part-5/station-report.csv) from 2,240 visits. Machining 373 + 226 + 1. Both stops total 840 s. | Separate waiting from active. Group stops independently. Run the [six refresh tests](../../presentation/fair/source/pilot/test_station_report.py). |
| Historical agreement | 120 shifts × 5 rows. Queue 222–231. [Five grouped totals](../../presentation/fair/source/evidence/part-6/station-totals.csv) and sorted rows match across engines. | Use seeds 42–161, check column order and regenerate history separately from the pitch. |
| Future scenarios | [2,000 rows](../../presentation/fair/evidence/capacity.csv). Examples 314/337/364/396. Successes 0/2/420/500. | Check seeds 42–541, fixed job 374, transferred seconds, downtime and inspection allowance. |
| Pickup separation | [350 distinct passes](../../presentation/fair/evidence/proposed-next-350.csv) by 27,000 s, within both limits. No exposed or first-pickup IDs. | Check seed 42 at 15 s, ID formatting and chronological selection. |

## Review record

- **Source** — [84f24d9](https://github.com/rheinwerk-dbs-team/rheinwerk-final-project/tree/84f24d9094d46c6dd39d5ca0be32ab99a586b181). All 56 supplied reference files matched after text line endings were normalized. All eight supplied CSVs matched the seed-42 regeneration. The seven supplied prompts contained 22 query examples, 15 distinct. Every result matched the exported snapshot.
- **Execution** — Linux x86-64, Python 3.14.10, SQLite 3.53.1 and DuckDB 1.5.6. Both verification modes, the station tests and the index experiment passed. Separate disposable edits to a visit, recheck, manifest, history total, trial and proposed ID were each detected. Windows PowerShell commands have not been tested on Windows.
- **Browser** — The supplied pitch and a fresh rebuild both passed the nine-screen Playwright checks, including traces, table filters, responsive widths and download. The test used Chromium with local HTML supplied by Playwright in offline mode because direct file navigation was blocked. The two exports matched byte for byte. The original Edge launch and Windows file opening remain untested.
- **Version differences** — The [earlier outline](../MODULE-OUTLINE.md) describes first-shift changes, whereas the pitch tests setup transfers on a second shift. An [older proof](../../evidence/part-1/proof/row-counts-and-checks.txt) counts 227 unfinished machining visits as waiting. Only 226 lacked a start. The [capacity script](../../presentation/fair/source/pilot/capacity.py) calls 373 held in a comment. Its formal status is unfinished and it stays outside both pickups.

For the operational risks and the real-world checks still needed, see the [decision checklist](README.md#what-must-happen-next).
