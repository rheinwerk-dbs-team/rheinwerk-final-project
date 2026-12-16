# Data dictionary · The 250th Housing

[Walkthrough](README.md) · [Run the checks](verification.md) · [Relationships and cardinalities](02-lyon.md)

The examples come from seed 42 and the integrated pitch export after both rechecks. **PK** identifies a row. **FK** names a referenced parent. A dash in the FK column means the table has no declared foreign key. SQLite checks references on connections that enable `PRAGMA foreign_keys=ON`. A view computes rows on demand and has no declared primary key.

The owner column identifies the role to consult about a dataset. It makes no claim about who wrote the code. Times use seconds from the relevant shift start. Prototypes have their own test clock. Width and fit use micrometres (µm), written as `um` in the input files.

## Eight input files

[CSV inputs](../../evidence/part-1/pilot-data) · [Production schema](../../presentation/fair/source/pilot/schema.sql) · [Quality schema](../../presentation/fair/source/pilot/quality.sql)

| Table and example | PK | FK | Units and missing values | Owner |
|---|---|---|---|---|
| `shift` · pilot-01, duration 27000, target 600, seed 42, synthetic | shift_id | — | Seconds and units. All required. | Nassar |
| `part` · 600 released into pilot-01 at 26955 | part_id | shift_id → shift | Seconds. All required. | Nassar |
| `operation` · 600 reached machining at 26986 | part_id, station | part_id → part | Seconds. NULL start means waiting. Start with NULL finish means active at cutoff. | Nassar / Mohamed |
| `downtime` · stop 1, pilot-01 machining, fixture adjustment from 7200 to 7560 | stop_id | shift_id → shift | Seconds. All required. | Nassar |
| `product_revision` · housing-A, Aluminium housing | revision_id | — | Design identifier and name. Both required. | Lyon |
| `test_spec` · housing-A, fit, um, 80 to 160 | revision_id, test_code | revision_id → product_revision | Inclusive µm limits. All required. Width uses 49900 to 50100. | Lyon |
| `specimen` · proto-02, housing-A, prototype, NULL | specimen_id | revision_id → product_revision, part_id → part | NULL part only for prototypes. Pilot links are unique. | Lyon |
| `test_measurement` · pilot-0329, housing-A, fit, 23956, 81 | specimen_id, test_code | (specimen_id, revision_id) → specimen, (revision_id, test_code) → test_spec | Seconds and µm. A missing reading has no row. | Lyon |

The [loader](../../presentation/fair/source/pilot/pilot.py) also supports an earlier width-only `inspection` table keyed by and referencing `part.part_id`. It has **zero rows** here. In this version the inspection visit is in `operation` and original readings are in `test_measurement`.

## From a quality outcome to a shipment

[Dispatch schema](../../presentation/fair/source/dispatch.sql) · [Session events](../../presentation/fair/source/web/app.js)

| Dataset and example | PK or view grain | FK or view inputs | Units and missing values | Owner |
|---|---|---|---|---|
| `test_outcome` · proto-02 fit 171 fails against 80–160 | View per specimen and required test | specimen, test_spec, test_measurement | µm and seconds. NULL reading and time yield pending. | Lyon |
| `specimen_outcome` · pilot-0600 pending | View per specimen | test_outcome | Fail takes precedence over pending, then pass. Prototype part IDs stay NULL. | Lyon |
| `incident` · pilot-01, last good 23400, alert 27000, failed reference | shift_id | shift_id → shift | Seconds. All required. One incident per shift in this model. | Lyon |
| `recheck` · pilot-0329, QC-02, 84, simulated reviewer, approve | specimen_id | specimen_id → specimen | µm. All required. No row until rechecked. | Lyon |
| `release_check` · pilot-0326, packed 1, exposed 1, fit 155 → 165, failed recheck | View per specimen | Quality views, part, shift, packing operation, incident, recheck | Flags are 0/1. Original fit and time can be absent. NULL new fit and decision mean no recheck. | Lyon / Gaber |
| `recheck_priority` · rank 3, pilot-0365, fit 155, margin 5, at 26443 | View per original exposed packed pass | release_check | µm and seconds. Rank survives later decisions. New fit is still NULL for 0365. | Mohamed |
| `manifest` · pilot-0329 | specimen_id | specimen_id → specimen | One required ID per selected housing. Absence means off the list. | Gaber |
| `audit` · sequence 8 records rollback of the swap | seq | — | Required session sequence and event text. No time or authenticated user field. | Gaber |

## Reports and planning

[Station copy](../../presentation/fair/source/pilot/station_report.py) · [History](../../presentation/fair/source/pilot/reporting_history.py) · [Snapshot tables](../../presentation/fair/source/build.py) · [Capacity](../../presentation/fair/source/pilot/capacity.py)

| Table and example | PK or logical key | FK | Units and missing values | Owner |
|---|---|---|---|---|
| `station_report` · pilot-01, machining, 373 finished, 226 waiting, 1 active, 3045114 wait, 600 arrivals, 840 downtime | shift_id, station | — | Counts and seconds. Zero totals for empty stations. Mean wait is undefined with zero arrivals. | Adam |
| `history` · history-0001, machining, same six totals as pilot-01 | Logical shift_id, station | — | Same eight columns. No NULLs expected. Parquet and the copied SQLite history have no PK constraint. | Mahmoud |
| `moves` · seed 42, 0 seconds moved, 314 packed, 58 failed, NULL finish | seed, seconds | — | Counts and seconds. NULL finish means the 350th pass was never packed by cutoff. | Mahmoud |
| `finishes` · 0 seconds moved, part 374 packed at 3042, width 49998, fit 111 | seconds, part_id | — | Seed 42 only. Seconds and µm. One row per packed pass per option. | Mahmoud |
| `proposed` · part 374 packed at 3042, width 49998, fit 111 | part_id | — | Seconds and µm. First 350 passes for 15 seconds at seed 42. Every field must be present for validation. | Mahmoud / Gaber |

The simulation tables accept NULL in several non-key fields. The expected contents above describe the exported data. Part numbers beyond 600 refer to new blanks and have no first-shift part row. Compare a planned ID with the manifest using `printf('pilot-%04d', part_id)`. Excluding all IDs without a first-shift match would silently drop 162 planned passes.
