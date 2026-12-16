# Module 2 · Lyon · Which boxes can go?

**Clear the 250 IDs on the verified pickup list.** In this simulation, the final fit gauge check fails. Of 293 packed passes, 44 need confirmation. That leaves 249. Independent approval of `pilot-0329` brings the total to 250. `pilot-0326` fails its recheck, and 42 others remain on hold.

[Project walkthrough and data dictionary](README.md) · [Pilot inputs](01-nassar.md) · [Ranking](03-mohamed.md) · [Dispatch controls](04-gaber.md)

## Follow the keys

The [production schema](../../presentation/fair/source/pilot/schema.sql) records the route. The [quality schema](../../presentation/fair/source/pilot/quality.sql) links measurements to revision-specific requirements. The [dispatch schema](../../presentation/fair/source/dispatch.sql) adds the incident, rechecks and pickup list. Read each line as the allowed counts at each end. For example, each operation belongs to one part, and a part may have many operations.

```text
shift            1 ─── 0..* part              shift_id
shift            1 ─── 0..* downtime          shift_id
part             1 ─── 0..* operation         part_id
part          0..1 ─── 0..1 specimen          part_id
product_revision 1 ─── 0..* specimen          revision_id
product_revision 1 ─── 0..* test_spec         revision_id
specimen         1 ─── 0..* test_measurement  specimen_id, revision_id
test_spec        1 ─── 0..* test_measurement  revision_id, test_code
shift            1 ─── 0..1 incident          shift_id
specimen         1 ─── 0..1 recheck           specimen_id
specimen         1 ─── 0..1 manifest          specimen_id
```

- A **primary key** identifies one row. `specimen_id` identifies the test subject. A **composite primary key** uses multiple columns. `(part_id, station)` allows one visit per station for each part in this model.
- A **foreign key** requires a valid parent when enforcement is enabled. Both composite references on `test_measurement` must agree on the revision, so a reading cannot use another design’s limits.
- **UNIQUE** on `specimen.part_id` prevents two subjects sharing a production part. A phase check requires a part for a pilot and a null link for a prototype. The [loader](../../presentation/fair/source/pilot/pilot.py) also checks every part has a specimen. The loaded pilot therefore has a one-to-one pairing and three separate prototypes.

## A reading, a verdict and a box

1. **Record the facts.** Python’s `shift_rows` supplies the simulated specifications and original measurements. Width must be 49,900–50,100 µm and fit 80–160 µm, both inclusive. A reading outside limits is valid evidence to store. For instance, `pilot-0325` passes fit at 131 µm but fails width at 49,897 µm.
2. **Evaluate required tests.** `test_outcome` starts with each specimen and its required tests. A `LEFT JOIN` keeps a missing reading visible as pending. `specimen_outcome` reports fail if any test fails, otherwise pending if any reading is missing, otherwise pass.
3. **Check packing.** `release_check` keeps the specimen even when inspection data or a packing visit is absent. A packing finish at or before 27,000 s sets `packed=1`. A missing visit or finish gives 0. An inner join to completed packing would hide both rejects and unfinished parts.
4. **Determine eligibility and membership separately.** The current status depends on phase, original tests, packing, exposure and any recheck. The manifest records which eligible IDs were actually selected. Even a packed pass can be blocked at dispatch.

## Work the gauge window

The scripted check at minute 390 was good. The one at minute 450 failed. The exact onset is unknown. Use **fit measurement time** in the affected shift. The rule `measured_s > 23400 AND measured_s <= 27000` excludes 23,400 exactly and includes 23,401 through 27,000. The demo assumes a single original fit gauge. A real line with several gauges would need instrument identity per reading and verified calibration records.

In the [nine-screen pitch](../../presentation/fair/README.md), choose **2 → E** for the [52 affected inspections](../../presentation/fair/evidence/quality-window.csv), then **4 → E** for the two rechecks. **D → Trace a housing** shows the completed scenario, regardless of screen. Download the SQLite snapshot there and use the [read-only instructions](README.md) for the queries below. The baseline alone lacks these views.

```sql
SELECT original_quality, packed, COUNT(*) AS inspections
FROM release_check WHERE exposed=1 GROUP BY original_quality, packed;

SELECT status, COUNT(*) AS units
FROM recheck_priority GROUP BY status;
```

| Original result | Packed | Count | Effect on the original 293 |
| --- | ---: | ---: | --- |
| Fail | 0 | 7 | Already excluded |
| Pass | 0 | 1 | Part 373 started packing at 26,987 s and never finished within the shift |
| Pass | 1 | 44 | Hold these IDs for independent confirmation |

Only the last group belongs to the 293. Subtracting all 52 would remove eight twice. The other 249 packed passes fall outside the documented window. A hold keeps potentially usable stock available for examination without declaring it defective.

## Trace four IDs after the rechecks

The quality scenario supplies two simulated QC-02 readings in [`simulatedReadings` and `inspect`](../../presentation/fair/source/web/app.js), reused by the [pitch builder](../../presentation/fair/source/simple.py). The original measurements remain in `test_measurement`. A separate `recheck` row records the second fit, gauge, reviewer and decision. SQLite evaluates the result against the stored limits.

```sql
SELECT c.specimen_id, c.original_quality, c.original_fit, c.new_fit,
       c.packed, c.status, m.specimen_id IS NOT NULL AS on_list
FROM release_check c LEFT JOIN manifest m USING (specimen_id)
WHERE c.specimen_id IN ('pilot-0326','pilot-0329','pilot-0600','proto-02')
ORDER BY c.specimen_id;
```

| ID | Inspection and packing | Current decision |
| --- | --- | --- |
| `pilot-0329` | Width 50,074 µm, fit 81 µm, packed by 23,977 s | Recheck 84 µm plus approval makes it eligible. Added as the 250th ID. |
| `pilot-0326` | Width 49,984 µm, fit 155 µm, packed by 23,753 s | Recheck 165 µm exceeds 160. Status is `failed recheck` even though the original passed. Off the list. |
| `pilot-0600` | Arrived at machining at 26,986 s. No start, readings or packing. | Quality pending, production unfinished. Off the list. |
| `proto-02` | Width 50,020 µm passes. Fit 171 µm fails. | Prototype with no part or packing visit. Excluded from the 600 and the list. |

The [ranking](../../presentation/fair/evidence/recheck-priority.csv) uses the **original** packed, exposed passes. It still has 44 rows, now split into 1 eligible, 1 failed recheck and 42 holds. Approval applies only to the measured ID. Each remaining hold still needs independent evidence.

## Checks and handoff

- [x] Ran the grouping and trace queries on both the shipped and rebuilt SQLite snapshots. The results matched the tables above. The window predicate returned false, true, true, false for 23,400, 23,401, 27,000 and 27,001 s respectively.
- [x] Replayed the scenario on a disposable Python/SQLite pilot. The [window](../../presentation/fair/evidence/quality-window.csv), [ranking](../../presentation/fair/evidence/recheck-priority.csv) and [pickup](../../presentation/fair/evidence/first-250.csv) matched every saved row.
- [ ] Give [Mohamed](03-mohamed.md) the 44 original IDs, phase, exposure, packing flag, original quality, fit values, limits and measurement seconds. Rank before consulting any second readings.
- [ ] Give [Gaber](04-gaber.md) the incident boundaries, original and independent readings, reviewer decisions, current eligibility and exact manifest IDs. Reconcile again at pickup. Before real use, verify calibration and physically scan each box. The remaining 350 need a separate production plan.

## Five oral questions

1. **Why keep a failing measurement?** It records what triggered rejection and permits an audit.
2. **Is a reading at minute 390 exposed?** No. That instant is the last good reference.
3. **Why hold only 44?** Seven failures and one unfinished box were already outside the packed total.
4. **Can an in-range recheck alone clear a held box?** No. The release view also requires approval.
5. **How do you prove a box was selected?** Look up the exact ID in `manifest` and check its current eligibility.

**Personal reflection.** What did you personally design or verify, and which work came from teammates or AI? Before writing a portfolio entry, use your own evidence to answer these questions.

- Why did you choose the time boundary you used?
- Which missing-record case was hardest to explain?
- Which trace or query did you use to verify the decision?

**Try one question aloud.** How could 0326 show a passing fit in the original measurement table yet still be blocked at pickup?
