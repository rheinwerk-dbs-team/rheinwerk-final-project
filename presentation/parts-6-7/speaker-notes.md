# RheinWerk slides 11–14

## 11 · Parquet Export for Production History

“Adam handed over five rows from the seed-42 shift, one for each station. I used the same SQLite query for 120 simulated shifts and exported the 600 station summaries to Parquet. DuckDB read them back and matched the SQLite results.”

Show the machining row from the shared CSV. The 226 waiting and 14 minutes of stops should be familiar from Part 5. [Evidence](../../evidence/part-6)

## 12 · Historical Reporting in DuckDB

“SQLite and DuckDB returned identical station totals. In this test, SQLite read the grouped totals faster. Parquet gave us a smaller file for sharing.”

Point to the 120-shift row. The read figures are medians of 21 timed reads per engine. The export figure times one export from an already-built SQLite report. Building that report happens before export. [Timings and query plans](../../evidence/part-6/benchmark.txt)

## 13 · Storage Choices for the Pilot

“I pass pilot-0001 to the SQLite lookup, which uses the specimen index to find part 1 and revision housing-A. Then the trace checks the readings and lists the station visits. This part failed fit because it measured 183 µm and the limit was 160 µm.”

Show [the saved trace](../../evidence/part-7/lookup.txt). Use SQLite for the working data and export Parquet for a history handoff when needed.

## 14 · Pilot Comparison and Decision

“Each run releases the same 600 parts. A housing counts as accepted only after it passes both tests and finishes packing by cutoff. Trial A saved 25 seconds per machining cycle and raised accepted output from 293 to 459. Trial B halved the fixture stops and reached 298. I’d validate the faster cycle first. It still leaves a gap of 141.”

The queue stays at machining. The failure-rate denominator is the number of tested housings, which changes as more parts reach inspection. The last part enters with 45 seconds left and needs at least 89 seconds in the other four stages alone. Review release timing as well as machining and quality before committing. [Trial results and settings](../../evidence/part-7)

## Rebuild or present offline

Use the [four-slide PDF](Parts6-7-deck.pdf) with the saved benchmark and trial output for a demo fallback. To regenerate the PDF from the saved evidence, install `reportlab` in the presentation environment and run:

```sh
python3.14 presentation/parts-6-7/build_slides.py
```
