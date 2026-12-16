# RheinWerk Components — Project Storyline

**The 250th Housing** · [Presentation](../presentation/fair/README.md) · [Speaking script](PRESENTATION-PLAYBOOK.md) · [Original module outline](MODULE-OUTLINE.md)

The customer’s truck needs 250 housings today. We have packed 293. Just before dispatch, the quality team calls. Would you still sign the release? The nine-screen pitch follows the quality decision and ends with the change we recommend testing on the line.

## The new contract

RheinWerk Components wins a contract to produce a new aluminium housing for an industrial equipment customer. The company wants to use a line that already makes a similar part. The new housing has a different drilling pattern, needs more precise positioning in the fixture, and must fit another component. Maya, the production supervisor, must find out whether the existing setup can deliver **600 accepted housings in a 450-minute shift**. That is one accepted housing every 45 seconds on average.

The idea comes from a bottleneck encountered during Mahmoud's AKL internship. RheinWerk, the product specifications, the shifts, and the trial settings are fictional. All records used here are generated for the project.

## First check the design, then test the line

The **prototype** phase checks whether specimens of revision `housing-A` meet the design requirements. Width must be 49,900–50,100 µm and fit clearance must be 80–160 µm, inclusive. For example, `proto-02` passed width at 50,020 µm and failed fit at 171 µm. A second specimen can pass at the limits, and another can still be waiting for a reading. The examples demonstrate the rules that every pilot housing will have to meet. Prototype specimens are excluded from shift totals. [Module 2 demo and trace explanations](MODULE-02-TRACEABILITY.md)

The **pilot** phase checks how those same design requirements affect output at production volume. The seed 42 simulation releases 600 housings, one every 45 seconds, and runs for 27,000 seconds. Each station handles one part at a time. Machining takes 62–78 seconds per part before stops and has two simulated fixture adjustments, lasting six and eight minutes.

**Preparation → Machining → Assembly → Inspection → Packing**

## What goes into the database

The team needs to know where a housing spent its time and what happened when it reached inspection. The generator provides the records that a real pilot would collect from the planner, operators, and inspectors. Python writes them to CSVs and loads them into SQLite. Each entry answers a specific question.

| Record | What it tells us |
| --- | --- |
| Shift and part release | Which shift and part we are looking at, when the part entered the line, and how much production time was available. |
| Station operation | When the part arrived, started and finished. The time from arrival to start is queue time. A blank start means it was still waiting at cutoff. A start without a finish means it was in process. |
| Machine stop | When machining was unavailable, for how long, and for what recorded reason. A stop is a single event even when many parts are affected. |
| Specification and measurement | Which revision and test apply, what the limits were, and what the part actually measured. Missing readings remain visible. |
| Packing operation | Whether a part that passed inspection finished packing by the cutoff. Both the quality pass and the completed packing step are required for acceptance. |

IDs connect the records. `pilot-0001` passed the width test and failed fit at inspection. `pilot-0600` was still waiting at machining at cutoff, so its inspection readings were pending. These two examples show the difference between the rejected and unfinished categories in the shift report. [Rebuild the database](PROJECT-HUB.md)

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

Of the 373 that completed inspection, 294 passed. One of those was still being packed, leaving 293 accepted. The 228 unfinished housings comprise 226 waiting at machining, one running there, and one still being packed. Accepted, rejected and unfinished therefore account for all 600 releases. [Saved baseline report](../evidence/part-1/report-pilot-01.txt)

## The last hour changes the first pickup

In the simulated incident, the fit gauge passes its reference check at minute 390 and fails at minute 450. Lyon stops loading. We join inspection times to packing records by ID. Of [52 inspections in that hour](../presentation/fair/evidence/quality-window.csv), seven already failed and one housing was still being packed. We hold the 44 packed housings until quality can recheck them. That leaves **249 cleared**, one short of the first pickup.

## Which housings go first?

We [rank all 44](../presentation/fair/evidence/recheck-priority.csv) by the distance to the closer fit limit. A small change in measurement could change a verdict near either edge. The earlier inspection breaks a tie, then the ID. We use a two-piece demonstration to show both possible outcomes. The other 42 remain on hold.

| Priority | Original fit | Reason | Independent measurement |
| --- | --- | --- | --- |
| 1 · 0329 | 81 µm | 1 above 80 | 84 µm, approved as the 250th housing |
| 2 · 0326 | 155 µm | 5 below 160, inspected before 0365 | 165 µm, blocked |

## What if a warehouse worker trusts the old label?

We deliberately try to replace approved 0329 with 0326 in the electronic pickup list. Deleting 0329 temporarily leaves 249 rows. Before accepting 0326, the [SQLite trigger](../presentation/fair/source/dispatch.sql) looks up its current status. The failed recheck makes it ineligible. SQLite rejects the insert. The application rolls back the transaction and verifies that the same [250 approved IDs](../presentation/fair/evidence/first-250.csv) remain. A physical dispatch process would also have to enforce scanning and reconcile the boxes with this list.

## How could we deliver the other 350?

We group all visits by station and count arrivals with no start time. Machining has 226 waiting, while the other four stations have none. A new blank arrives every 45 seconds. Machining needs 62–78 seconds before stops. In 120 simulated baseline shifts, the queue ends between 222 and 231. SQLite and the saved DuckDB results agree on the five station totals.

Mohamed proposes checking the job ticket and staging the next blank while the machine works on the current housing. Preparation averages 27.05 seconds per new blank, leaving 17.95 seconds on average. We test five-second increments within that gap. The Python model charges every transferred second to preparation. We have no measured time for the individual setup tasks.

| Setup moved | Accepted and packed in the example second shift | Simulated shifts reaching 350 |
| --- | ---: | ---: |
| 0 s | 314 | 0 / 500 |
| 5 s | 337 | 2 / 500 |
| 10 s | 364 | 420 / 500 |
| 15 s | 396 | 500 / 500 |

## Why test 15 seconds first?

We missed 600 in one shift. Ask the customer to take 250 now and provisionally plan [350 more](../presentation/fair/evidence/proposed-next-350.csv) for another staffed shift. We recommend timing a 15-second transfer on the line because 10 seconds missed 80 of the 500 matched trials. The [simulation](../presentation/fair/evidence/capacity.csv) assumes a verified gauge, 50 minutes reserved for reviews, two stops totalling 14 minutes and up to 250 new blanks. None of the suspect stock counts toward the 350. Confirm the new preparation load, quality and pickup time before promising delivery. The model cannot guarantee a real shipment.
