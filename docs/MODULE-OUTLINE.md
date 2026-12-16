# Original module outline

For the ten-minute fair pitch, see the [current storyline](STORYLINE.md). This earlier outline retains the module slide plans and alternative first-shift experiments.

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

## How we locate the bottleneck and decide what to test

Machining had the largest queue and an average wait of 84.59 minutes. The average includes the time already spent waiting by parts still queued at cutoff. Preparation finished all 600, and assembly and inspection each completed 373 with no queue at cutoff. Within this simulation, that makes machining the first station to investigate. The 14 minutes of stops and the slower cycle range are separate candidates for improvement. The inspection failures are a separate loss to track on both trials.

Even at 62 seconds for every housing and without any stops, a single machining station could complete at most **435 housings** in 27,000 seconds. A fixture trial can quantify the benefit of reducing stops within that capacity limit. The release schedule sets another limit. The final housing enters with 45 seconds left. The four other stages take at least **89 seconds** in total, so a change to machining alone cannot get all 600 packed on time under this exact release schedule. These bounds come from the simulated inputs. [Station durations and release schedule in the generator](../pilot/pilot.py)

## How the seven parts tell one story

Six presenters cover 14 slides. Mahmoud covers Parts 6 and 7 so the reporting experiment leads into the storage and production decisions.

| Part | Presenter | Slide titles | What we show |
| --- | --- | --- | --- |
| [1 · Module 1](PROJECT-HUB.md#run-the-verified-baseline) | Nassar | 1. New Part, Existing Production Line<br>2. One Pilot Shift in SQLite | Introduce the contract and rebuild the simulated baseline. |
| [2 · Module 2](MODULE-02-TRACEABILITY.md) | Lyon | 3. Part History and Quality Data<br>4. Prototype and Pilot Testing | Follow individual specimens using IDs and show pass, fail, and pending results. |
| [3 · Module 3](PROJECT-HUB.md#module-3) | Mohamed | 5. The Bottleneck Query<br>6. Index and Input Checks | Use a parameterised SQL query to locate the queue. Compare SQLite query plans, timings, and results with and without the index. |
| [4 · Module 4](PROJECT-HUB.md#module-4) | Gaber | 7. Rules Enforced by SQLite<br>8. Import Replay and Recovery | Replay an import, show how SQLite rejects an invalid batch, and trace the status of an improvement action. |
| [5 · Module 5](PROJECT-HUB.md#module-5) | Adam | 9. Normalized Production Records<br>10. Live Query and Reporting Copy | Keep source records in related tables. Build a reporting copy with one row per shift and station, and check its results and refresh cost. |
| [6 · Module 6a](PROJECT-HUB.md#module-6a) | Mahmoud | 11. Parquet Export for Production History<br>12. Historical Reporting in DuckDB | Compare the same historical results in SQLite and DuckDB. Record read times, export time, and file sizes. |
| [7 · Module 6b](PROJECT-HUB.md#module-6b) | Mahmoud | 13. Storage Choices for the Pilot<br>14. Pilot Comparison and Decision | Explain the role of SQLite for lookups and updates. Use the reporting measurements to decide whether to keep Parquet, then compare the production trials. |

The database work supports the production decision at each step. The station query turns part-level events into one shift summary. The index experiment checks how quickly SQLite can return that summary. Import checks keep the comparison consistent when files are replayed or rejected. The action history is where Maya can record who is responsible for a proposed change and follow its status.

The team keeps the operating records in SQLite so it can look up a part and record or update inspections and actions. For historical questions across many shifts, the team will check whether a flat reporting copy and a Parquet export queried by DuckDB are worth maintaining. Compare the same counts and grouped results first, then compare reading time separately from building or exporting the copy. A faster database query helps the team make decisions sooner. A faster machining trial changes the simulated number of housings the line can produce. [Part 1 slides and demo evidence](../presentation/part-1)

## Test the changes and reach a decision

Start with the saved seed 42 baseline and log two proposed actions. Each trial changes one production setting so the team can tell what caused any improvement.

| Comparison | Change to test | Question it answers |
| --- | --- | --- |
| Baseline | Keep machining at 62–78 seconds with both original stops. | What did the current setup deliver under the pilot assumptions? |
| Trial A | Shorten the machining cycle and retain the original stops. | How much does cycle time contribute to the queue and the shortfall? |
| Trial B | Shorten the fixture-adjustment stops and retain the original machining cycle. | How much output can the line recover by reducing interruptions? |

Record the exact settings before running either trial. Hold the shift window, release schedule, starting conditions, product revision, acceptance limits, and random inputs for unchanged factors fixed. Save the same output for each run, including accepted parts, the gap to 600, the inspection failure rate among tested parts, waiting by station, and downtime.

Maya can then choose which improvement to validate first. Prefer the change that increases accepted output while keeping quality under control. Check where the queue ends up after machining improves. If both trials fall short, report the remaining gap and use the new evidence to decide what to test next. That could include a combined change, more machining capacity, a separate quality investigation, or changing the release plan so the final units have enough time to finish. Evaluate those changes with their own recorded assumptions. The two trial results and the final recommendation are still pending.

Before committing to the customer's target, Maya would verify the selected setup over repeated pilots and check that housings still meet the same width and fit limits. The simulated results guide the next trial. Repeated pilot evidence is needed to decide whether the line is ready for production.

After launch, the same traceability could help customer service link a complaint to a part or batch and check its production and inspection history. This is a possible extension within the Part 7 discussion.
