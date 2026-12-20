# The 250th Housing

**[Open the interactive presentation](https://rheinwerk-dbs-team.github.io/rheinwerk-final-project/)** · Runs in your browser with no download.

[Download the website ZIP](https://github.com/rheinwerk-dbs-team/rheinwerk-final-project/raw/refs/heads/main/presentation/fair/RheinWerk-Pitch.zip) · [PDF backup](The%20250th%20Housing.pdf) · [Earlier ten-slide PowerPoint](The%20250th%20Housing.pptx) · [Story](../../docs/STORYLINE.md) · [Presenter script](../../docs/PRESENTATION-PLAYBOOK.md)

For offline use, extract the ZIP, then double-click the HTML file. The [standalone HTML](The%20250th%20Housing.html) also works after download. Use an arrow key to change screens, F for full screen, R to replay and Home to restart. Choose **Database** or press D to trace a housing, browse the SQLite tables and views, or save a snapshot for offline inspection. Try 0326, 0329 and 0600. The database shows the simulation after both rechecks. Use **Evidence** or E to see the query and records for the current screen. Press Escape or Back to pitch to return. The nine-screen presentation runs locally in a browser. All data and events are simulated.

## Evidence for questions

- [Full interactive demo](evidence/Full%20demo.html) for detailed queries, alternate scenarios and record lookup. Download before opening. This version has its own navigation.
- [52 inspections](evidence/quality-window.csv), [44 rankings](evidence/recheck-priority.csv), [pickup one](evidence/first-250.csv), [planned pickup two](evidence/proposed-next-350.csv) and [2,000 trial results](evidence/capacity.csv).
- [Dispatch rules](source/dispatch.sql), [station query](source/pilot/station_report.sql), [capacity model](source/pilot/capacity.py) and [DuckDB checks](source/pilot/reporting_history.py).
- [Research review](research/RheinWerk-Project-Review.pdf) and [supplementary experiments](research/RheinWerk-Review-Evidence.zip) document earlier tests and assumptions. Use the current rankings above for the pitch.

## Rebuild

From this directory use Python 3.14 and the pinned DuckDB dependency.

```sh
python -m pip install -r source/pilot/requirements-part-6.txt
python source/build.py
python source/simple.py
```

The Python build generates the pilot, checks import replay, runs paired trials and compares SQLite with DuckDB reading Parquet. The evidence demo bundles the data, SQL.js runtime, fonts and source in one file. The second script builds the pitch from the same data and shared functions. Its browser database stays in memory. Open the regenerated HTML directly.

For the optional browser checks, install Node.js, playwright-core and Microsoft Edge, then run `node simple-test.cjs` and `node simple-print.cjs` inside `source`. The latter uses the screenshots to create the PDF. Repackage the HTML after rebuilding.

The reporting and simulation snapshot incorporates work from [the team reporting branch](https://github.com/rheinwerk-dbs-team/rheinwerk-final-project/tree/59eea0f9f8365a5f82196a87dd1cc4c849e87786). This stays separate from the module branches so they can be reviewed and merged independently. AI assistance supported scenario drafting, code, tests, and presentation design. Remaining work includes timing setup on a real line and verifying the process with a calibrated gauge.
