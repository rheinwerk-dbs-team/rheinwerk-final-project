# The 250th Housing · Project walkthrough

**Can the first 250 go?** Yes, in the simulation. Quality cleared 0329 as the 250th housing. The [pickup list](../../presentation/fair/evidence/first-250.csv) contains exactly 250 distinct eligible IDs. The independent recheck failed for 0326, and 42 other packed units remain on hold.

**Why did the line miss 600 in one shift?** New blanks arrived every 45 seconds. Machining needed 62–78 seconds per part before stops. At cutoff, 226 were still waiting there. Of the 600 releases, 293 passed inspection and finished packing, 79 failed inspection and 228 were unfinished.

**What should we test for the remaining 350?** Time a 15-second transfer of setup work to preparation during a second staffed shift. It reached 350 in 500 of 500 simulated scenarios. Ten seconds missed 80 times. Verify the gauge, supply, staffing, setup times and pickup deadline before making a delivery promise.

[Run the checks on Windows or Linux](verification.md) · [Data dictionary](data.md) · [Pitch and evidence](../../presentation/fair/README.md) · [Presenter playbook](../PRESENTATION-PLAYBOOK.md)

## Follow the records

The review uses the [integrated version at 84f24d9](https://github.com/rheinwerk-dbs-team/rheinwerk-final-project/tree/84f24d9094d46c6dd39d5ca0be32ab99a586b181/presentation/fair). All production, inspection and shipment records are fictional.

```text
Python shift_rows(42) → eight CSVs → pilot.load → SQLite operational records
  ├─ parts + visits + stops ────────────────┐
  └─ specimens + limits + readings          │
       → test_outcome → specimen_outcome    │
       → join packing visit and incident    │
       → release_check → recheck_priority  │
                 ↑          │               │
                 └─ QC-02 rechecks          │
       → eligible scan → manifest           │
                                            ↓
                               station_report.sql → 5 station rows
                                      │
                  repeat for 120 baseline shifts → SQLite reporting copy
                                      └→ Parquet → DuckDB row and totals checks

Seed-42 handoff → capacity.py → 500 paired scenarios × 4 transfers
                              → example finishes and proposed next 350

build.py → pilot + dispatch schema + reports + history + simulation results
         → SQL dump embedded in Full demo.html
simple.py → The 250th Housing.html → SQL.js in-memory SQLite
          → incident, rechecks, scans, rollback, live queries and .sqlite export
```

[build.py](../../presentation/fair/source/build.py) regenerates capacity and reads the saved Parquet history. [simple.py](../../presentation/fair/source/simple.py) reuses the demo’s data and functions. At startup [loadPilot](../../presentation/fair/source/simple.js) runs the incident and both rechecks. **D** opens the [database browser](../../presentation/fair/source/database.js) at that completed state even while screen 2 describes the earlier hold. **E** opens [evidence](../../presentation/fair/source/evidence.js) for the current screen. Escape returns to the pitch.

A lookup of 0326 runs SQL against the in-memory database. Counting wins in `moves` is also a live query, but Python already produced those 2,000 outcomes. Changing slides runs neither Python nor DuckDB. The simpler `pilot.db` has the original records and quality views only.

## Who checks each handoff?

Each name identifies an assigned responsibility. See the linked guide for the worked examples, checks and oral questions.

| Guide | Question and inputs | Implementation and output | Check and next handoff |
|---|---|---|---|
| [1 · Mohamed Nassar](01-nassar.md) | Can we reproduce the shift from seed 42? | [generate and load](../../presentation/fair/source/pilot/pilot.py) turn eight CSVs into one pilot | Replay adds zero rows. Send tests to Lyon and visits to Mohamed. |
| [2 · Lyon](02-lyon.md) | Which packed units had an exposed reading? | [Quality views](../../presentation/fair/source/pilot/quality.sql) and the incident identify 52 inspections | Reconcile 7 + 1 + 44. Send the original 44 to Mohamed and approvals to Gaber. |
| [3 · Mohamed, process analyst](03-mohamed.md) | Who goes first? Where is the queue? | [Priority SQL](../../presentation/fair/source/dispatch.sql) and visit counts give the order and bottleneck | Check the 0326 tie and trace 0600. Give Lyon the order and Mahmoud the transfer assumptions. |
| [4 · Gaber](04-gaber.md) | Can a failed ID replace an approved one? | [Scan and rollback](../../presentation/fair/source/web/app.js) restore the manifest | Compare all 250 IDs and recheck eligibility before release. Keep pickup two provisional. |
| [5 · Adam](05-adam.md) | Can we summarize 2,240 visits without duplication? | [Refresh](../../presentation/fair/source/pilot/station_report.py) stores five rows in a separate reporting database | Compare every field with the live query. Pass the eight columns to Mahmoud. |
| [6a · Mahmoud](06-mahmoud.md) | Is machining congested across shifts? | [History export](../../presentation/fair/source/pilot/reporting_history.py) gives 600 rows for 120 shifts | Compare sorted rows and five grouped totals. Show Gaber the 222–231 range. |
| [6b · Mahmoud](06-mahmoud.md) | Can a second shift supply another 350? | [Capacity model](../../presentation/fair/source/pilot/capacity.py) compares four settings at the same seeds | Check success counts, finish times, limits and disjoint IDs. Give Gaber the conditions for a trial. |

## Three decisions to demonstrate

### 1. Release by ID

On screens 2–5, distinguish **inspection** (both tests must pass for acceptance), **packing** (finished by 27,000 s), **eligibility** (the current quality rule allows release) and **membership** (the ID is on the list).

The good check at 23,400 s is excluded and the alert at 27,000 s is included. Of [52 exposed inspections](../../presentation/fair/evidence/quality-window.csv), seven were rejects and one pass was still packing. Only **44** belonged to the 293, leaving **249** eligible. The [priority list](../../presentation/fair/evidence/recheck-priority.csv) uses the smaller distance to 80 or 160 µm, then time and ID. Check these four traces in **D**.

| ID | Original evidence | What follows |
|---|---|---|
| 0329 | Fit 81, just 1 µm above 80 | First recheck. 84 plus approval restores eligibility and fills place 250. |
| 0326 | Fit 155, 5 µm below 160. Its 23,737 s beats 0365 at 26,443 s. | Second recheck. 165 fails. A scan using the old label is blocked. |
| 0600 | Arrived at machining at 26,986 s. No start. | Unfinished with 14 seconds of waiting and no readings. |
| proto-02 | Width 50,020 passes. Fit 171 fails. | Design sample with no production part. It contributes nothing to shift totals. |

Deleting 0329 leaves 249. The trigger aborts the insert of 0326. The application explicitly rolls back the deletion and compares sorted IDs. A count alone cannot detect an incorrect substitution.

### 2. Find the bottleneck

On screen 6 compare [all five station rows](../../presentation/fair/source/evidence/part-5/station-report.csv). Preparation finished 600, assembly and inspection each finished 373, and packing finished 293 with one active. None had a waiting queue. Machining had 373 finished, 226 waiting and one active. Two stops added 840 s. Even at 62 seconds per part without stops, one machine could finish at most 435 in 27,000 seconds. The gauge incident changes release eligibility independently of this capacity limit.

### 3. Choose a trial

Screens 7–9 show two different experiments. The 120 baseline shifts test persistence. The 500 future seeds per option test recovery from the same pilot handoff.

| Seconds moved | Example packed passes | [Reached 350](../../presentation/fair/evidence/capacity.csv) | Misses |
|---:|---:|---:|---:|
| 0 | 314 | 0/500 | 500 |
| 5 | 337 | 2/500 | 498 |
| 10 | 364 | 420/500 | 80 |
| 15 | 396 | 500/500 | 0 |

Check the ticket and stage the next blank during the current cut. Charge the same time to preparation. Its 27.05 s average leaves 17.95 s, but a 31 s cycle plus 15 takes 46 s. Measure both queues. The [example 350](../../presentation/fair/evidence/proposed-next-350.csv) include 188 existing jobs and 162 from new blanks. None come from suspect stock.

## What must happen next?

1. **Before loading**, Lyon and Gaber should verify the gauge history, record independent decisions, recheck current eligibility and reconcile each scan. In a disposable test, moving the last good check to minute 360 left 20 of the listed IDs ineligible. Stop if eligibility changes. The session log also needs durable operator and time records for real use.
2. **Before promising the balance**, Mohamed and Mahmoud should time each task across repeated cycles. Verify buffer space, staffing, blank supply, the 50-minute inspection allowance and customer timing. Stop if preparation backs up or the transfer cannot be performed safely. The trial results verify the calculations under assumed inputs.
3. **Before presenting**, Nassar and Adam should rerun the [regression checklist](verification.md), record versions and compare the refreshed report. Use this order for the project README — customer decision, demo, setup, responsibilities, evidence and open risks.

## Five questions for the team

1. **Why did 293 boxes leave us one short?** Removing 44 packed passes awaiting confirmation left 249.
2. **Why did 0329 go first?** Its original fit was closest to a limit. The later readings played no part in ranking.
3. **What restored 0329?** Application rollback reversed the earlier deletion after SQLite blocked the replacement.
4. **Why compare rows as well as totals?** Moving a value between shifts could leave station sums unchanged.
5. **Why test 15 seconds if 10 produced 364?** Ten missed in 80 other scenarios. Fifteen still needs a time study.

**Before drafting any portfolio entry, what did you personally implement, run or interpret?** Identify a file, change or result you can demonstrate. Credit teammates and AI assistance separately. AI assisted with this review, its checks and the study guides.

- Which decision did you influence, and what evidence changed your view?
- Which discrepancy was hardest to explain?
- Which check did you run yourself, and what would have counted as failure?

**First practice question** — Why would subtracting all 52 exposed inspections from 293 give the wrong pickup count?
