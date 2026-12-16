# Modules 6a and 6b · Mahmoud · History and capacity

**Machining ended every simulated baseline shift with 222–231 housings waiting. Test moving 15 seconds of setup to preparation.** Of the four options in the pitch, only 15 seconds reached 350 accepted and packed units in all 500 scenarios. The first 250 have a [checked manifest](04-gaber.md). The next 350 require another staffed shift, inspection and a fresh release decision.

Use the [integrated pitch](../../presentation/fair/README.md) at `84f24d9`. The [earlier trials](../../presentation/fair/source/pilot/production_trials.py) shorten machining or stops in **shift one**. They answer a different question. On screens 8 and 9 press **E** for capacity and history respectively. **D** opens the tables. The browser queries SQLite live over precomputed results. Run the SQL below on a [read-only copy of its export](README.md).

## 6a · Did the queue persist?

1. [Adam’s report](05-adam.md) condenses 2,240 visits into [five rows](../../presentation/fair/source/evidence/part-5/station-report.csv). In [reporting_history.py](../../presentation/fair/source/pilot/reporting_history.py), `make_shift(42)` regenerates the pilot and queries it read-only. `verify_handoff` checks the header and every value against that CSV.
2. `run` uses seeds 42–161, assigning IDs `history-0001` through `history-0120`. One row per shift and station gives 120 × 5 = 600 rows. `make_reporting_copy` stores these in temporary SQLite. `compare_engines` batches them into DuckDB and writes [Zstandard-compressed Parquet](../../presentation/fair/source/evidence/part-6/station-history.parquet).
3. Check all eight columns ordered by shift and station, then independently group by station and compare the five [totals](../../presentation/fair/source/evidence/part-6/station-totals.csv). Totals alone could hide a queue assigned to the wrong shift. [build.py](../../presentation/fair/source/build.py) imports the saved Parquet into `history` and checks the grouping. Regenerate the history separately to check its origin.

```sql
SELECT COUNT(DISTINCT shift_id) AS shifts,
       MIN(waiting) AS low, MAX(waiting) AS high,
       SUM(finished) AS done, SUM(waiting) AS queued, SUM(active) AS running,
       SUM(arrivals) AS arrivals
FROM history WHERE station = 'machining';
```

Across 120 shifts, 44,745 finished + 27,136 waiting + 119 active = 72,000 arrivals. The smallest queue was 222, the largest 231. The pilot’s 226 is typical under these assumptions. Other stations had zero waiting at cutoff throughout. This establishes persistence in the model. A real line needs observation.

### Why keep both formats?

The **history** row in [comparison.csv](../../presentation/fair/source/evidence/part-6/comparison.csv) records a 32,768-byte SQLite reporting copy and a 4,777-byte Parquet file. The median grouped read was **0.197 ms in SQLite** and **0.906 ms in DuckDB**. Export took **379.36 ms** separately, including the SQLite read, transfer and Parquet write.

Parquet stores similar values together and compresses repeated station names and counts well. On only 600 rows, file metadata, decoding and query setup can outweigh the smaller scan. SQLite suits individual lookups, constraints and transactional writes. DuckDB can query the compact historical copy directly. Rebenchmark at the intended scale before choosing on speed.

These are [saved measurements](../../presentation/fair/source/evidence/part-6/benchmark.txt) on Darwin arm64. Both engines fetched all groups, alternating order for five warm-ups and 21 timed rounds. Recomputing the [sample](../../presentation/fair/source/evidence/part-6/timing-samples.csv) medians confirms the figures. New timings will vary.

## 6b · Can another shift fill the balance?

[capacity.py](../../presentation/fair/source/pilot/capacity.py) holds the seed-42 handoff fixed. Time restarts at zero.

| Parts | Starting condition and work |
|---|---|
| 373 | Still packing. The model reserves 11 seconds to finish it and excludes it. The code comment says “on hold” but its formal pilot status is `unfinished`. |
| 374 | Machining began at 26,935 s. Of 72 seconds, 65 elapsed before cutoff, leaving seven. The job stays fixed across seeds. |
| 375–600 | All 226 already had preparation. Each requires only the newly transferred setup there. |
| 601–850 | Up to 250 new blanks arrive every 45 seconds starting at zero. Each needs normal preparation plus the transfer. |

For each remaining job, `run` adds the transferred seconds to preparation and subtracts them from machining. For example, 27 and 70 seconds become 42 and 55. Checking the ticket and staging the blank can overlap the preceding cut if preparation has room. Cutting speed and crew stay fixed. A long preparation of 31 + 15 = 46 seconds exceeds the 45-second arrival interval. Watch for a new queue.

Two machining stops cost 6 + 8 minutes. Inspection reserves 50 minutes as a fixed allowance, independent of the 42 remaining packed holds. No suspect unit counts. Only widths of 49,900–50,100 µm and fits of 80–160 µm inclusive can proceed to packing, which must finish by 27,000 seconds.

`draws` supplies the same job times and measurements to all four settings within each seed. This isolates the setup change. Seeds 42–541 give 500 paired scenarios and **2,000 rows** in [capacity.csv](../../presentation/fair/evidence/capacity.csv), one per seed and transfer.

```sql
SELECT seconds, MAX(CASE WHEN seed=42 THEN packed END) AS example,
       COUNT(*) AS trials, COUNT(DISTINCT seed) AS seeds,
       SUM(packed >= 350) AS hits, SUM(packed < 350) AS misses,
       ROUND(100.0 * AVG(packed >= 350), 1) AS hit_pct
FROM moves GROUP BY seconds ORDER BY seconds;
```

| Moved | Seed 42 packed | Range | Reached 350 | Missed | Hit rate |
|---:|---:|---:|---:|---:|---:|
| 0 s | 314 | 284–327 | 0/500 | 500 | 0% |
| 5 s | 337 | 307–350 | 2/500 | 498 | 0.4% |
| 10 s | 364 | 333–380 | 420/500 | 80 | 84% |
| 15 s | 396 | 364–411 | 500/500 | 0 | 100% |

Ten seconds works in the example but misses in 16% of trials. Fifteen leaves at least 14 units of headroom here. These frequencies depend on the assumed inputs. The [full demo](../../presentation/fair/source/web/app.js) also shows separate sensitivity results. With just 200 new blanks, the saved 15-second result falls to 271/500. This extra case sits outside the four-option table.

### Check the proposed pickup

Compare the [first 250](../../presentation/fair/evidence/first-250.csv) with the [first 350 passes from seed 42 at 15 seconds](../../presentation/fair/evidence/proposed-next-350.csv). Format the numeric part ID like a specimen ID before comparing.

```sql
SELECT COUNT(*) AS planned, COUNT(DISTINCT part_id) AS unique_ids,
       SUM(packed_s BETWEEN 0 AND 27000 AND width_um BETWEEN 49900 AND 50100
           AND fit_um BETWEEN 80 AND 160) AS valid,
       SUM(printf('pilot-%04d',part_id) IN (SELECT specimen_id FROM manifest)) AS overlap,
       SUM(part_id IN (SELECT part_id FROM release_check WHERE exposed=1)) AS exposed,
       SUM(part_id BETWEEN 374 AND 600) AS existing,
       SUM(part_id BETWEEN 601 AND 850) AS new_blanks,
       MAX(packed_s) AS last_finish_s
FROM proposed;
```

All **350** are unique and valid, with **zero** overlap and **zero** exposed IDs. They include 188 from existing work and 162 from new blanks. Part 788, the 350th pass, finishes at 23,852 seconds (397 min 32 s). The 46 additional passes in this scenario fall outside the proposal.

## Reproduce and hand off

From the repository root, set `$python` to the [Python 3.14 executable with DuckDB installed](README.md). Use a fresh folder. The history script requires a new output directory. The capacity script overwrites its CSVs in the working directory.

```powershell
$pilot = (Resolve-Path .\presentation\fair\source\pilot).Path
$run = New-Item -ItemType Directory -Path (Join-Path $env:TEMP ([guid]::NewGuid().ToString()))
Push-Location $run.FullName
try {
    & $python "$pilot\reporting_history.py" history --shifts 120
    & $python "$pilot\capacity.py"
} finally {
    Pop-Location
}
```

- [x] Review rerun with Python 3.14.10 and DuckDB 1.5.6 matched all 600 regenerated rows and five totals against saved evidence. The 2,000 trial rows and proposed IDs matched as parsed CSVs. The three queries above were checked on the exported snapshot.
- [ ] **Gaber’s decision** — authorize a timed trial only. Confirm a staffed second shift, sufficient blanks, verified gauge, buffer space, split delivery and pickup deadline. Stop if the tasks cannot move safely, preparation backs up, inspection is unreliable or fewer than 350 cleared pieces can be ready on time. Scan and reconcile any actual shipment.
- [ ] **Proposed sensitivity test** — in a scratch copy increase only the inspection allowance from 50 to 75 minutes. Keep seeds and all other settings fixed. Compare paired changes in misses and time to 350. This test remains open.

## Five oral questions

1. **Why check rows and groups?** Rows detect misassigned shifts. Groups check the decision totals.
2. **Why can the smaller file read slower?** Fixed costs can dominate a 600-row scan.
3. **Why reuse seeds?** Each transfer faces identical job draws within a scenario.
4. **Why reject a promise based on 396?** It is one simulated shift with unmeasured setup times.
5. **How can 227 unfinished machining jobs supply 350 passes?** New blanks supplement them. The example uses 162 new passes.

Before drafting a portfolio entry, what did you personally implement, run or interpret, and where did teammates or AI assist?

- Which result most influenced your choice of trial?
- What was hardest about separating history from future scenarios?
- Which comparison did you check yourself, and how would you detect a mismatch?

**First practice question** — If the ten-second example cleared 364, what evidence would you show Gaber before choosing a setting?
