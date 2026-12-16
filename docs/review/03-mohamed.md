# Module 3 · Mohamed, process analyst

**Recheck 0329 first, then 0326.** The first regained approval and brought the simulated pickup to 250. The second failed. **Test moving 15 seconds of setup from machining to preparation** for a second staffed shift. Machining accounts for all 226 waiting housings. The queue tells us where work accumulated. It gives no evidence about what caused the gauge failure.

[Project review and setup](README.md) · [Quality inputs](02-lyon.md) · [Dispatch controls](04-gaber.md)

## Which two housings need another measurement first?

Start with Lyon’s fit readings taken after 23,400 seconds up to and including 27,000 seconds. Of [52 exposed inspections](../../presentation/fair/evidence/quality-window.csv), seven already failed and one pass was still in packing. That leaves 44 packed passes to hold and 293 − 44 = 249 immediately eligible.

In [dispatch.sql](../../presentation/fair/source/dispatch.sql), `recheck_priority` filters that original group, computes the smaller gap to the two fit limits and assigns consecutive ranks. A small change can cross the nearer limit. This rule measures sensitivity. It cannot estimate a failure probability or give a random sample of the batch.

```sql
WITH margins AS (
    SELECT specimen_id, original_fit, measured_s,
           MIN(original_fit - lower_limit, upper_limit - original_fit) AS margin_um
    FROM release_check
    WHERE exposed = 1 AND packed = 1 AND phase = 'pilot' AND original_quality = 'pass'
)
SELECT ROW_NUMBER() OVER (ORDER BY margin_um, measured_s, specimen_id) AS priority,
       specimen_id, original_fit, margin_um, measured_s
FROM margins ORDER BY priority LIMIT 3;
```

| Priority | Housing | Original fit (µm) | Distance to nearer limit (µm) | Inspection (s) | Later result |
| ---: | --- | ---: | --- | ---: | --- |
| 1 | 0329 | 81 | min(81 − 80, 160 − 81) = 1 | 23,956 | 84, approved |
| 2 | 0326 | 155 | min(155 − 80, 160 − 155) = 5 | 23,737 | 165, failed |
| 3 | 0365 | 155 | min(155 − 80, 160 − 155) = 5 | 26,443 | Pending |

0326 beats 0365 on time. If both margin and time tie, the specimen ID settles the order. The [simulated readings](../../presentation/fair/source/web/app.js) enter only after selection. The trigger `require_next_recheck` checks the first ranked ID still on hold before each insert, preventing a skipped priority. Completed cases keep their original ranks.

**Checked on a fresh seed-42 pilot with the incident added.** Inserting 0326 first raised the priority error. After recording 0329 and then 0326, all [44 ranked rows](../../presentation/fair/evidence/recheck-priority.csv) matched the CSV, 42 were held and 0365 was next. Repeat the read on the [pitch](../../presentation/fair/README.md) database export. The basic pilot alone lacks these views.

```sql
SELECT priority, specimen_id, original_fit, margin_um, measured_s, new_fit, status
FROM recheck_priority ORDER BY priority LIMIT 3;
```

## Where does the line lose capacity?

Each `operation` row represents one visit. A missing start means the part was still waiting at cutoff. A start without a finish means work was active. Count the five stations directly on the single-shift pilot.

```sql
SELECT station, COUNT(*) AS arrivals, COUNT(finished_s) AS finished,
       SUM(started_s IS NULL) AS waiting,
       SUM(started_s IS NOT NULL AND finished_s IS NULL) AS active
FROM operation GROUP BY station ORDER BY station;
```

| Station | Arrivals | Finished | Waiting | Active |
| --- | ---: | ---: | ---: | ---: |
| Assembly | 373 | 373 | 0 | 0 |
| Inspection | 373 | 373 | 0 | 0 |
| Machining | 600 | 373 | 226 | 1 |
| Packing | 294 | 293 | 0 | 1 |
| Preparation | 600 | 600 | 0 | 0 |

All five rows matched the [station report](../../presentation/fair/source/evidence/part-5/station-report.csv). The [full query](../../presentation/fair/source/pilot/station_report.sql) also filters by shift, retains idle stations and totals stops separately. Counting missing machining **finishes** gives 227 because 0374 was already running. The 226 waiting, 0374 machining and 0373 packing account for all 228 unfinished. For example, 0600 reached machining at 26,986 seconds and waited the final 14 seconds.

[The generator](../../presentation/fair/source/pilot/pilot.py) releases a blank every 45 seconds. Even the shortest machining cycle in the 62–78 second range exceeds that interval. Two fixture adjustments add 360 + 480 = 840 seconds of downtime. By the time the alert arrives, the queue has already formed.

## What should change on the line?

```sql
SELECT COUNT(*) AS visits, ROUND(AVG(finished_s - started_s), 2) AS mean_seconds,
       MAX(finished_s - started_s) AS longest
FROM operation WHERE station = 'preparation';
```

The 600 simulated visits averaged 27.05 seconds. That leaves 45 − 27.05 = 17.95 seconds on average. Test checking the next ticket and staging the blank during the current cut. Moving 20 seconds exceeds the average gap. Even 15 seconds can turn a 31-second cycle into 46 seconds.

| Setup moved | Average new-blank preparation | Seed 42 packed passes | [Trials reaching 350](../../presentation/fair/evidence/capacity.csv) |
| ---: | ---: | ---: | ---: |
| 0 s | 27.05 s | 314 | 0/500 |
| 5 s | 32.05 s | 337 | 2/500 |
| 10 s | 37.05 s | 364 | 420/500 |
| 15 s | 42.05 s | 396 | 500/500 |

The preparation column adds each transfer to the pilot average. The last two columns come from [capacity.py](../../presentation/fair/source/pilot/capacity.py) output. Ten seconds missed 80 times despite passing the example. The project supplies no stopwatch data for the individual tasks.

## Would an index help the query?

Run `python docs/review/benchmark_queue.py` from the repository root with Python 3.14. [The experiment](benchmark_queue.py) generates a temporary pilot, inspects the existing key and compares two in-memory copies of the same 2,240 visits. Only one receives `CREATE INDEX queue_cover ON operation(station, started_s, finished_s)`. Both use `ANALYZE`, `EXPLAIN QUERY PLAN` and the station query above. After four warm-ups each, the test alternates execution order and times 40 complete fetches per copy.

| Python 3.14.10 · SQLite 3.53.1 | Observed plan | Median read |
| --- | --- | ---: |
| Existing key (part_id, station) | Scan operation, temporary B-tree for grouping | 0.781 ms |
| Added queue_cover | Scan covering index in station order | 0.373 ms |

All five rows matched the saved report on every read. The new index contains all columns needed for this query. The test excluded index construction and write costs. Record local medians even if the index is slower. This experiment leaves the project schema and physical cycle times unchanged. The [separate Module 3 branch benchmark](https://github.com/rheinwerk-dbs-team/rheinwerk-final-project/blob/2e5fd4c6da47b6ea169704a27cb39634ba7d4b93/evidence/part-3/benchmark.txt) tests a different question about selecting one shift from 120.

## Demonstration and handoff

- [ ] Press E on screens 3, 6 and 7 for the [ranking, queue and preparation evidence](../../presentation/fair/source/evidence.js). Use D → Browse tables → `recheck_priority` to explain the tie. Trace 0600 and show its missing start.
- [ ] Give Gaber the approved ID, the failed ID and the 42 remaining holds. Only eligible IDs may enter the manifest.
- [ ] Give [Mahmoud](06-mahmoud.md) the handoff for 0374 and the queue of 0375–0600. Charge every transferred second to preparation and remove it from machining. Queued parts need only the extra setup there. Keep crew, cutting speed and quality limits fixed. Exclude suspect stock.
- [ ] Before any promise, time each proposed task and record both queues across repeated cycles. Reassess if preparation builds a persistent queue, setup cannot move safely or the verified gauge, staffing, blanks or pickup window are unavailable.

## Oral practice

1. **Why check 0329 before the earlier 0326?** Its 1 µm margin takes precedence over inspection time.
2. **Why keep 44 ranks after two rechecks?** The rank documents the original selection. Current status determines who remains pending.
3. **Why do 227 machining visits have no finish?** One had started and 226 had yet to start.
4. **Why can the index help?** The station-first index groups adjacent visits and supplies both timestamps without another table lookup.
5. **Why time preparation if 15 seconds won all 500 trials?** The model assumes transferable work. A long preparation cycle could exceed the arrival interval.

Before writing a portfolio entry, identify what you personally did and what teammates or AI supplied. Reflect on one question at a time.

1. Which tie-break rule did you choose or evaluate, and why?
2. Which unfinished part was hardest to classify?
3. How did you verify that an index preserved every result?
