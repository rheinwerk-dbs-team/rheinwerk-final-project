# Part 5 · Station reporting

**Adam Salman · Database engineer · Slides 9–10**

Maya needs the machining queue at the end of the pilot. For a single check, the live query takes about 1.4 ms. If several people open the same report, they can reuse a five-row copy. The original SQLite records remain the source for corrections and part lookups.

[Slides 9–10](../../presentation/part-5/Part5-deck.pdf) · [ER diagram](../../docs/media/module-02-erd.png) · [SQL](../../pilot/station_report.sql) · [Python](../../pilot/station_report.py) · [Run and plans](benchmark.txt) · [Five rows for Part 6](station-report.csv)

## Run the comparison

From the repository root, use Python 3.14 and the standard library. If you already have the seed-42 database, skip the first two commands. The generator expects a fresh directory.

```sh
python pilot/pilot.py generate my-pilot --seed 42
python pilot/pilot.py load my-pilot my-pilot/pilot.db
python pilot/pilot.py trace my-pilot/pilot.db pilot-0001
python pilot/station_report.py my-pilot/pilot.db --benchmark
python pilot/test_station_report.py -v
```

The script opens `pilot.db` read-only and writes `my-pilot/pilot.stations.db`. Every run replaces the selected shift in one transaction. If an insert fails, SQLite rolls back the deletion. Refresh after corrections. For independent simulations using the same shift ID, use separate directories.

## Slide 9 · What does one row mean?

In the [production schema](../../pilot/schema.sql), a part belongs to one shift. The key `(part_id, station)` allows one visit per station for this line. In the [quality schema](../../pilot/quality.sql), a specification belongs to a revision and test, while each reading belongs to a specimen and test. A new measurement therefore needs no copy of the limits.

The [trace of pilot-0001](../part-1/trace-pilot-0001.txt) has four station visits and two readings. Width passed at 50,019 µm. Fit failed at 183 µm against 80–160 µm. Joining every visit to both readings produces eight rows for four visits. An inner join would also drop parts still waiting for inspection. The station query counts visits before any quality analysis.

## Slide 10 · What did the comparison show?

Each row is keyed by `(shift_id, station)`. An arrival is one recorded visit. A finish time counts as finished, a missing start as waiting, and a start without a finish as active. Those three counts must add up to arrivals. The table stores total queue time in `wait_s` and recorded stop duration in `downtime_s`, both in seconds.

The query sums stops before joining them to station totals. The two machining stops lasted 360 and 480 seconds, giving **14 minutes** of downtime. Joining them directly to 600 visits would count each stop 600 times.

| Machining at cutoff | Finished | Waiting | In process | Arrivals | Total wait | Mean wait |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Live and copy | 373 | 226 | 1 | 600 | 3,045,114 s | 84.59 min |

The generator leaves a missing start for a part still in the queue. Its wait runs from arrival to the 27,000-second cutoff. Using only the 374 recorded starts gives 84.53 minutes and drops 226 arrivals. Counting all 600 gives `3,045,114 / 600 / 60 = 84.59` minutes, matching the [team report](../../docs/expected-report-pilot-01.txt). The 373 completions refer to machining. Only 293 housings passed inspection and finished packing by cutoff.

The [benchmark](benchmark.txt) used one synthetic shift, 2,240 visits and five report rows. After a warm-up, each of seven rounds refreshed the copy and fetched both complete results, alternating the read order. All eight columns matched for every row. The timings exclude startup, CSV export and printing.

| Operation | Median | What SQLite did |
| --- | ---: | --- |
| Live read | 1.412 ms | Grouped station visits and stops separately |
| Copy read | 0.022 ms | Looked up the shift by the reporting table's primary key |
| Refresh | 5.252 ms | Replaced the five rows and committed the transaction |

Each read saves about 1.390 ms. Dividing 5.252 by 1.390 gives 3.78, so four reads between refreshes cover the cost on this machine. These figures compare two ways to produce a report. A separate before/after index test needs the same query on both sides. Timings vary with storage and load.

## Handoff to Part 6

The [CSV](station-report.csv) has one row per `(shift_id, station)`. To reproduce the rows, run the command below. For a comparison across multiple shifts, use unique shift IDs and calculate the weighted mean in minutes as `SUM(wait_s) / 60.0 / NULLIF(SUM(arrivals), 0)`. A station with no arrivals has no mean.

```sh
python pilot/station_report.py my-pilot/pilot.db --csv
```

## Talk track · about 35 seconds

**9.** “Follow this housing on the diagram. It visited four stations and had two readings. Its width passed, but the clearance was too large. Joining each visit to both readings gives eight rows, so I count visits directly.”

**10.** “Both reports show 226 waiting at machining. A copy reads faster, but refreshing it costs more than three live queries. For one check, I'd use the live query. Mahmoud can use the same five rows for the storage comparison.”

For a failure rehearsal, add `--shift missing` to the report command. It exits with `Unknown shift: missing`. Remove that option to show the verified report again. If time is short, use the saved results on slide 10.
