# Module 3 · The bottleneck query

[SQL](../../pilot/bottleneck.sql) · [Station report](report.txt) · [Plans and measurements](benchmark.txt) · [Slides 5–6](../../presentation/part-3/Part3-deck.pdf)

## Where this fits in The 250th Housing

The two slides below follow the [original module outline](../../docs/MODULE-OUTLINE.md). Keep them available for technical questions during the [nine-screen pitch](../../docs/PRESENTATION-PLAYBOOK.md).

On screen 6, Nassar explains the queue. The [Part 5 report](../../presentation/fair/source/evidence/part-5/station-report.csv) counts 2,240 station visits across 600 housings. Its machining row gives the same average wait as our query, 3,045,114 seconds divided by 600 arrivals and then by 60, or 84.59 minutes. Only machining ended the shift with a queue.

On screen 7, Nassar introduces Mohamed’s proposal to check the next job ticket and stage the blank during machining. Preparation averaged 27.05 seconds per 45-second interval, leaving 17.95 seconds on average. A 15-second transfer could push the longest preparation cycle from 31 to 46 seconds. Time both tasks and watch for a new queue at preparation before promising the remaining 350 housings.

The index experiment uses 120 **baseline** shifts. The [second-shift trials](../../presentation/fair/evidence/capacity.csv) test 500 scenarios per setup option. The index affects report time only.

## Demo

From the repository root, use Python 3.14 and a fresh output directory.

```sh
python3.14 pilot/pilot.py generate my-pilot-3 --seed 42
python3.14 pilot/pilot.py load my-pilot-3 my-pilot-3/pilot.db
python3.14 pilot/pilot.py trace my-pilot-3/pilot.db pilot-0600
python3.14 pilot/bottleneck.py report my-pilot-3/pilot.db pilot-01
python3.14 -m unittest discover -s pilot -v
python3.14 pilot/bottleneck.py benchmark
```

The report opens the pilot read-only. Replace `pilot-01` with `""` or `missing` to see the two error messages. Both exit with status 2. To rebuild the PDF, print [slides.html](../../presentation/part-3/slides.html) from Chromium with backgrounds enabled and headers and footers disabled.

## Slide 5 · From one part to the whole queue

Lyon showed us pilot-0600 waiting at machining. How many other housings were in the same position? Of 600 arrivals, 373 finished machining, one was still running and 226 were waiting. The remaining unfinished housing was in packing. That accounts for all 228 unfinished units.

Each visit contributes time from arrival until work starts or the shift ends. The two stops count once each, separately from the visits. The [tests](../../pilot/test_bottleneck.py) check all five rows against Part 1 and a three-part example where 420 seconds of total waiting gives an average of 2.33 minutes and the two stops total three minutes.

## Slide 6 · How quickly can Maya retrieve the report?

We generated 120 shifts from seeds 42–161, giving each shift and its parts unique IDs. Both runs read `pilot-01` on one in-memory SQLite database. The original schema retains its primary keys. Adding an index on `part(shift_id)` changed the plan from `SCAN p` to `SEARCH p USING COVERING INDEX idx_part_shift`. SQLite stores the integer part key in that index, so it can find the 600 matching part IDs without reading the full part table.

Each run used ANALYZE, three warmups and 21 timed reads including fetching all rows. We excluded history generation, index creation and planning diagnostics. Median time fell from 4.187 to 1.387 ms on this machine. All 48 results matched. Timings vary with hardware and SQLite version. This experiment measures reporting speed only. It leaves production capacity unchanged.

The shift ID is bound as a value. Empty input and unknown shifts get distinct errors. Gaber will show how the database protects the records when someone imports a batch.
