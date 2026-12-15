# RheinWerk slides 11–14

## 11 · Parquet Export for Production History

“Adam handed over five rows from the seed-42 shift. Each row describes one station in one shift. I used that same SQLite query for 120 simulated shifts and checked that Parquet preserved every row.”

Show the machining row from the shared CSV. The 226 waiting and 14 minutes of stops should be familiar from Part 5. [Evidence](../../evidence/part-6)

## 12 · Historical Reporting in DuckDB

“SQLite and DuckDB returned identical station totals. In this test, SQLite read the grouped totals faster. Parquet gave us a smaller file for sharing.”

Point to the 120-shift row. A refresh also has an export cost, which is measured separately. [Timings and query plans](../../evidence/part-6/benchmark.txt)

## 13 · Storage Choices for the Pilot

“Here is a real lookup in our simulated shift. When I pass pilot-0001, SQLite uses the specimen index and shows me the failed fit and station history. This is the data Maya would use during a shift.”

Show [the saved trace](../../evidence/part-7/lookup.txt). Use SQLite for the working data and export Parquet for a history handoff when needed.

## 14 · Pilot Comparison and Decision

“Each run releases the same 600 parts. Faster machining raises output by 166, compared with five from shorter stops. We’d validate the faster cycle first. That still leaves 141 housings short.”

The queue stays at machining. The failure rate is among parts that were tested. The last part enters with 45 seconds left and needs at least 89 seconds in the other four stages alone. Review release timing as well as machining and quality before committing. [Trial results and settings](../../evidence/part-7)

## Rebuild or present offline

Use the [four-slide PDF](Parts6-7-deck.pdf) with the saved benchmark and trial output for a demo fallback. To regenerate the PDF from the saved evidence, install `reportlab` in the presentation environment and run:

```sh
python3.14 presentation/parts-6-7/build_slides.py
```
