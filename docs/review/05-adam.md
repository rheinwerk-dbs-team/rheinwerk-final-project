# Module 5 · Adam · Reporting the machining queue

**Machining had 226 housings waiting at cutoff.** Count each station visit once, sum stops separately and check the five summary rows against the read-only pilot. Keep the original events for questions about individual housings. Only the [dispatch checks](04-gaber.md) can establish which of the 293 packed housings belong on the pickup list.

## What does one row represent?

The [production schema](../../presentation/fair/source/pilot/schema.sql), [quality schema](../../presentation/fair/source/pilot/quality.sql) and [report schema](../../presentation/fair/source/pilot/station_report.py) define these primary keys.

| Table | One row | Primary key |
|---|---|---|
| `shift` | One production shift with duration, target and seed | `shift_id` |
| `part` | One housing released into a shift | `part_id` |
| `operation` | One visit by a housing to a station | `(part_id, station)` |
| `downtime` | One machine stop with start, end and reason | `stop_id` |
| `specimen` | One test subject, with a unique part link for pilot units and no part link for prototypes | `specimen_id` |
| `test_spec` | One required test and its limits for a product revision | `(revision_id, test_code)` |
| `test_measurement` | One original reading of one test for a specimen | `(specimen_id, test_code)` |
| `station_report` | Totals for one station in one shift | `(shift_id, station)` |

- **First normal form** uses individual values. Width and fit occupy separate rows, each with a single value and timestamp.
- **Second normal form** requires non-key attributes to depend on the whole of each candidate key. A visit's times describe a specific part at a specific station. In `test_measurement`, however, the specimen alone determines `revision_id`. Repeating it lets two composite foreign keys enforce that the test belongs to the specimen's revision. This partial dependency means the measurement table falls short of 2NF and 3NF.
- **Third normal form** also guards against indirect dependencies. A part identifies its shift, and the shift determines its target. Storing the target in `shift` gives one place to update it. A proposed rule such as `test_code → unit` across every revision needs confirmation from quality. Two tests in one revision cannot establish that dependency.

## A join that doubles the wait

Try this on a read-only pilot. Housing 0329 visited five stations and had two original readings. The join returns ten rows and **18,064 seconds** of wait.

```sql
SELECT COUNT(*) AS rows_seen, SUM(o.started_s - o.arrived_s) AS wait_s
FROM operation AS o
JOIN specimen AS s USING (part_id)
JOIN test_measurement AS m USING (specimen_id)
WHERE o.part_id = 329;
```

For 0329 all five visits started. Its only wait was 23,817 − 14,785 = **9,032 seconds** at machining. Remove both joins to obtain five rows and that total. If the original quality outcome is needed, replace both joins with `LEFT JOIN specimen_outcome AS q ON q.part_id = o.part_id AND q.phase = 'pilot'`. That view gives one outcome per pilot unit. Counting distinct parts alone would still leave the inflated sum.

## From 2,240 visits to five rows

1. [`station_report.sql`](../../presentation/fair/source/pilot/station_report.sql) groups visits by shift and station. A finish means completed, a missing start means waiting, and a start without a finish means active. Machining accounts for **373 + 226 + 1 = 600 arrivals**. The other active housing was at packing.
2. The [generator](../../presentation/fair/source/pilot/pilot.py) omits arrivals at or after 27,000 seconds and leaves starts at or after cutoff blank. SQL uses `COALESCE(started_s, duration_s) - arrived_s`. Housing 0600 contributes 27,000 − 26,986 = 14 seconds so far. Check these cutoff conventions again for external data.
3. Divide accumulated wait by **all arrivals**, including zero waits and unfinished visits. Machining averaged 3,045,114 ÷ 600 ÷ 60 = **84.59 minutes**. An empty station has no meaningful average.
4. The stops group adds 360 + 480 = 840 seconds once. Joining the two stops directly to 600 machining visits would produce 1,200 rows and 504,000 seconds of downtime. A five-station list crossed with the shift and left joined to both groups keeps even empty stations, with missing totals set to zero.

In the [offline pitch](../../presentation/fair/README.md), open screen 9, press **E**, then use **D → Browse tables**. Compare `operation` with `station_report` and filter the latter for `machining`. The queries below were checked on the [downloaded snapshot](README.md). Compare the counts with the [saved CSV](../../presentation/fair/source/evidence/part-5/station-report.csv).

```sql
SELECT COUNT(*) AS visits, COUNT(DISTINCT part_id) AS parts
FROM operation;  -- 2,240 visits, 600 parts

SELECT station, arrivals, finished, waiting, active,
       ROUND(wait_s / 60.0 / NULLIF(arrivals, 0), 2) AS mean_wait_min, downtime_s
FROM station_report WHERE shift_id = 'pilot-01' ORDER BY station;
```

| Station | Arrivals | Finished | Waiting | Active | Mean wait (min) | Downtime (s) |
|---|---:|---:|---:|---:|---:|---:|
| Assembly | 373 | 373 | 0 | 0 | 0 | 0 |
| Inspection | 373 | 373 | 0 | 0 | 0 | 0 |
| Machining | 600 | 373 | 226 | 1 | 84.59 | 840 |
| Packing | 294 | 293 | 0 | 1 | 0 | 0 |
| Preparation | 600 | 600 | 0 | 0 | 0 | 0 |

## Reproduce the refresh and benchmark

Run in PowerShell from the repository root with Python 3.14. The tests use disposable pilots. Each benchmark run below creates a fresh directory.

```powershell
$src = "presentation/fair/source/pilot"
$dir = Join-Path $env:TEMP ([guid]::NewGuid().ToString())
$db = Join-Path $dir "pilot.db"
py -3.14 "$src/test_station_report.py" -v
py -3.14 "$src/pilot.py" generate $dir --seed 42
py -3.14 "$src/pilot.py" load $dir $db
Get-FileHash $db
py -3.14 "$src/station_report.py" $db --shift pilot-01 --benchmark
py -3.14 "$src/station_report.py" $db --csv
Get-FileHash $db
```

[`run()`](../../presentation/fair/source/pilot/station_report.py) opens `pilot.stations.db` beside the source, attaches `pilot.db` with `mode=ro` and fetches the live rows. Within one transaction, `refresh()` deletes only the selected shift, inserts the new totals and requires five rows. A failed insert rolls back the deletion. **After commit**, `verify()` compares all eight fields in station order. If equality fails, withhold the copy and investigate before exporting. The [pitch build](../../presentation/fair/source/build.py) embeds the same summary inside its downloadable database.

**Measured on the integrated code at `84f24d9`** with Linux x86-64, Python 3.14.10 and SQLite 3.53.1. Seven warm rounds alternated read order, fetched all rows and checked equality every time.

| Operation | Median (ms) | Min–max (ms) |
|---|---:|---:|
| Live query | 1.926 | 1.342–2.252 |
| Copy read | 0.031 | 0.018–0.042 |
| Refresh including commit | 3.680 | 3.045–4.192 |

The copy used a primary-key search. The live query also grouped visits and stops. A single fresh read cost less than refreshing the copy here. Repeated reads of a closed shift can benefit from the copy. A changed source can leave it stale, so refresh after corrections or use the live query when freshness matters. These timings depend on this machine and workload.

## Verification and handoff

All six [tests](../../presentation/fair/source/pilot/test_station_report.py) passed. The exported CSV also matched the saved file byte for byte.

- [x] Repeated seed-42 exports give the same five rows and leave the source hash unchanged.
- [x] One arrival at 26,910 with no start contributes 90 seconds. Empty packing remains visible.
- [x] Inserting 599 arrivals against 600 accounted-for visits fails the balance check.
- [x] A second shift refresh preserves the first shift.
- [x] A file containing unrelated tables stays untouched.
- [x] An interrupted insert and a missing shift preserve the prior report.

Give [Mahmoud](06-mahmoud.md) the verified CSV with this exact header.

```csv
shift_id,station,finished,waiting,active,wait_s,arrivals,downtime_s
```

The first two columns are text, followed by six nonnegative integers. Use seconds for both durations, no nulls and one row per key. [`reporting_history.py`](../../presentation/fair/source/pilot/reporting_history.py) compares the rebuilt pilot with this CSV, then uses two `VARCHAR` and six `BIGINT` columns for Parquet export. Preserve totals so a combined mean can use total wait divided by total arrivals.

## Oral practice

| Question | Short answer |
|---|---|
| Why do 600 parts produce 2,240 visits? | A part visits multiple stations and some stop before packing. |
| Why keep the original events? | The five totals cannot identify which housing waited or when it started. |
| What stops a second visit to the same station? | The composite key. Rework would require a visit identifier or sequence. |
| Why could a balanced report still be wrong? | Duplicating every visit doubles both sides of the balance equation. Compare against source events. |
| Why keep a copy if it can go stale? | Repeated reads of a stable shift avoid regrouping. Refresh and verify when inputs change. |

**Before writing a portfolio entry, what did you personally implement, run or review?** Identify any teammate or AI assistance. Work through these reflections one at a time.

1. Which decision about the report's key or refresh strategy can you explain from your own work?
2. Which join or cutoff case was hardest to reason about, and why?
3. What evidence did you inspect to establish that the source stayed unchanged?
