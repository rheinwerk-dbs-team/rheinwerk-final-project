# RheinWerk Components — Project Storyline

## The new contract

RheinWerk Components wins a contract to produce a new aluminium housing for an industrial equipment customer. The company plans to use its existing production line. The new housing needs a different drilling pattern, more precise positioning, and a fit check against another component. Maya, the production supervisor, must find out whether the line can deliver **600 accepted housings in a 450-minute shift**. That is one accepted housing every 45 seconds on average.

The idea comes from a bottleneck encountered during Mahmoud's AKL internship. RheinWerk, the product specifications, the shifts, and the trial settings are fictional. All records used here are generated for the project.

## First check the design, then test the line

The **prototype** phase checks a few examples of the housing against revision `housing-A`. Its limits are inclusive. Width must be 49,900–50,100 µm and fit clearance must be 80–160 µm. For example, `proto-02` passed width at 50,020 µm and failed fit at 171 µm. These tests show what the product must meet before it counts as good. Prototype specimens are excluded from shift totals. [Prototype trace](../evidence/part-1/trace-proto-02.txt)

The **pilot** phase checks what the full line can deliver in one shift. The seed 42 simulation releases 600 housings, one every 45 seconds. Each station handles one part at a time. Machining takes 62–78 seconds per part before stops and has two simulated fixture adjustments.

**Preparation → Machining → Assembly → Inspection → Packing**

Python generates the CSV logs and loads them into SQLite. The logs record each part's release, station arrival, processing start and finish, machine stops, and test readings. IDs connect the records so we can follow one part through the line or summarise the entire shift. A housing counts as accepted after it passes both tests and finishes packing by the shift cutoff. [Run the pilot and inspect the schema](PROJECT-HUB.md)

## What the pilot showed

| Seed 42 baseline for `pilot-01` | Result |
| --- | ---: |
| Released | 600 |
| Accepted by cutoff | 293 |
| Failed inspection | 79 |
| Unfinished at cutoff | 228 |
| Shortfall | 307 |
| Waiting at machining at cutoff | 226 |
| Average machining wait | 84.59 min |
| Recorded machining downtime | 14 min |
| Inspection failure rate among tested parts | 79 of 373 (21.2%) |

Machining had the biggest queue. Besides the 226 waiting, one housing was in machining and one was still being packed. Test failures also reduced accepted output. The team will compare changes to machining and the fixture while tracking both throughput and quality. [Saved baseline report](../evidence/part-1/report-pilot-01.txt)

## How the seven parts tell one story

Six presenters cover 14 slides. Mahmoud covers Parts 6 and 7 so the reporting experiment leads into the storage and production decisions.

| Part | Presenter | Slide titles | What we show |
| --- | --- | --- | --- |
| 1 · Module 1 | Nassar | 1. New Part, Existing Production Line<br>2. One Pilot Shift in SQLite | Introduce the contract and rebuild the simulated baseline. |
| 2 · Module 2 | Lyon | 3. Part History and Quality Data<br>4. Prototype and Pilot Testing | Follow individual specimens using IDs and show pass, fail, and pending results. |
| 3 · Module 3 | Mohamed | 5. The Bottleneck Query<br>6. Index and Input Checks | Use a parameterised SQL query to locate the queue. Compare SQLite query plans, timings, and results with and without the index. |
| 4 · Module 4 | Gaber | 7. Rules Enforced by SQLite<br>8. Import Replay and Recovery | Replay an import, show how SQLite rejects an invalid batch, and trace the status of an improvement action. |
| 5 · Module 5 | Adam | 9. Normalized Production Records<br>10. Live Query and Reporting Copy | Keep source records in related tables. Build a reporting copy with one row per shift and station, and check its results and refresh cost. |
| 6 · Module 6a | Mahmoud | 11. Parquet Export for Production History<br>12. Historical Reporting in DuckDB | Compare the same historical results in SQLite and DuckDB. Record read times, export time, and file sizes. |
| 7 · Module 6b | Mahmoud | 13. Storage Choices for the Pilot<br>14. Pilot Comparison and Decision | Explain the role of SQLite for lookups and updates. Use the reporting measurements to decide whether to keep Parquet, then compare the production trials. |

The database benchmarks measure how quickly the team can get answers from the data. The production trials measure what happens to the simulated line when a setting changes. [Part 1 slides and demo evidence](../presentation/part-1)

## The decision we still need to make

Compare the seed 42 baseline with two separate trials. The first changes only machining duration. The second changes one fixture effect, such as shortening fixture-adjustment stops. Keep the product revision, test limits, release schedule, starting conditions, shift length, and random inputs for unchanged factors fixed.

For each trial, compare accepted output, the remaining gap to 600, the inspection failure rate, and waiting by station. Check whether a queue moves elsewhere and whether quality holds as throughput changes. Use those results to recommend which change Maya should test next. If the best trial still misses 600, state the remaining gap. The intervention results and the final recommendation are still open.

After launch, the same traceability could help customer service link a complaint to a part or batch and check its production and inspection history. This is a possible extension within the Part 7 discussion.
