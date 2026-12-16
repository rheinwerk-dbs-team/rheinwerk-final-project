# Module 4 · Gaber · Can the pickup leave?

**Authorize the 250 IDs in the simulated first pickup.** The current list has 250 distinct eligible housings and matches the approved file exactly. SQLite blocked a scan of 0326. The app restored 0329. Keep the second pickup provisional.

[Project review and setup](README.md) · [Dispatch rules](../../presentation/fair/source/dispatch.sql) · [Approved IDs](../../presentation/fair/evidence/first-250.csv)

## Decision log

| Rule | Data and evidence | Decision | Remaining risk |
|---|---|---|---|
| An exposed packed pass needs independent clearance. | [52 inspections](../../presentation/fair/evidence/quality-window.csv) include seven rejects and one still packing. | Hold 44 of 293 packed passes. Stop loading at 249 eligible. | The last verified gauge check defines the window. |
| Release only eligible IDs. | [Recheck results](../../presentation/fair/evidence/recheck-priority.csv) clear 0329 and block 0326. The swap test restores the exact list. | Approve the 249 plus 0329. Keep 42 pending and the failed recheck out. | A scan must match the physical box. Eligibility can change later. |
| Promise the balance only after validating the process. | [Paired trials](../../presentation/fair/evidence/capacity.csv) reach 350 in 500/500 runs at 15 seconds and 420/500 at 10. | Trial 15 seconds of setup in preparation. Keep the [350 proposed IDs](../../presentation/fair/evidence/proposed-next-350.csv) separate. | Setup time, staffing, blanks, gauge and deadline need confirmation. |

## Follow a scan

1. The `release_check` view combines the original inspection, packing by cutoff, incident window and independent result. It marks prototypes, rejects and unfinished pieces as ineligible. An unexposed packed pass is eligible. An exposed one needs an in-range result **and** approval.
2. Before inserting a recheck, `check_scope` requires an exposed hold. `require_next_recheck` requires the first pending [rank](03-mohamed.md). Both conditions apply regardless of which trigger runs first.
3. Quality supplies the simulated QC-02 readings. **0329** goes from 81 to 84 µm, within 80–160 inclusive, with decision `approve`. **0326** goes from 155 to 165 µm. Its decision field says `hold`, while the view classifies it as `failed recheck` because the reading exceeds 160.
4. `release_gate` checks current eligibility before every manifest insert. The `manifest.specimen_id` primary key prevents a repeated scan. `locked_id` rejects updates, so changing a box requires removing its entry and scanning the replacement. Deletes are allowed.

Open the [pitch](../../presentation/fair/README.md) locally. On screen 5 press **E** for the [trigger and swap evidence](../../presentation/fair/source/evidence.js). Press **D**, trace each ID, then filter `manifest` in **Browse tables**. Only 0329 should appear. [loadPilot()](../../presentation/fair/source/simple.js) runs the exercise at startup, so the database always shows both completed rechecks.

### Why rollback matters

[rollbackTest()](../../presentation/fair/source/web/app.js) saves the ordered IDs and starts a transaction. Removing 0329 leaves **249**. The insert of 0326 triggers `RAISE(ABORT, 'Quality gate blocked this housing')` and the count stays **249**. That error cancels only the insert. The application's `finally` block explicitly runs `ROLLBACK`, restoring 0329. It compares all sorted IDs, the count and 0329 membership. A one-for-one swap could preserve the count while loading the wrong box.

[build.py](../../presentation/fair/source/build.py) tests a different risk. It loads the eight inputs twice. [pilot.load()](../../presentation/fair/source/pilot/pilot.py) compares existing records with the supplied rows and skips duplicate inserts on identical replay. That test happens before dispatch begins.

## Reproduce the checks

Download the pitch's **.sqlite** snapshot through **D**. From the repository root, run the [dispatch checker](check_dispatch.py) with the actual download path. It opens the file read-only and tests a separate in-memory database.

```powershell
py -3.14 docs/review/check_dispatch.py "$HOME\Downloads\RheinWerk-pilot.sqlite"
```

These checks ran against the integrated snapshot from `84f24d9`. Extra test readings exist only inside rolled-back trials.

| Executed case | Observed result |
|---|---|
| Remove and rescan approved 0329, then repeat | Restored the list, then hit the primary key. |
| Scan held 0365 or substitute failed 0326 | Both blocked. The swap rolled back to the same 250. |
| Update 0329 directly to 0326 | Blocked by `locked_id`. |
| Try rank 4 (0368) before rank 3 (0365) | Blocked. Rank 3 accepted a valid test result. Ranks 1 and 2 already have results, so retrying them would test the wrong starting state. |
| Try rechecking unexposed 0002 | `check_scope` blocked it even with the priority trigger temporarily removed on the copy. |
| Interrupt after deletion | A simulated Python exception triggered rollback. All IDs matched. |
| Record 120 µm for 0365 with decision `hold` | Rank 4 stayed blocked and another rank 3 insert failed the primary key. A controlled review path is needed for unresolved decisions. |
| Move the last good check to minute 360 | The same 250 remained listed, but **20 became ineligible**. Rolling back restored clearance. |

### Audit and final release

The exported `audit` table has nine session entries. Run `SELECT * FROM audit ORDER BY seq` to see the alert, two sets of blocked scan/request/result, rollback summary and reporting comparison. The [full demo](../../presentation/fair/source/web/app.js) can also log shift opening and plan verification. The app writes messages explicitly. Direct incident edits left the log unchanged. It has no authenticated operator or event time.

The full demo's CSV export checks eligibility again. The insert trigger alone cannot remove stale entries. Run this check immediately before loading, alongside an exact ID comparison. The left join also catches missing status records.

```sql
SELECT COUNT(*) AS listed, COUNT(DISTINCT specimen_id) AS unique_ids,
       SUM(status IS NOT 'eligible') AS ineligible
FROM manifest LEFT JOIN release_check USING (specimen_id);
-- Expected 250, 250, 0
```

**Proposed field checks** include a forced restart mid-batch, a second operator changing clearance during loading, and a box-to-scan reconciliation. Require a durable record of operator, time and decision changes before real use.

## Handoff checklist

- [ ] Ask [Lyon](02-lyon.md) for verified gauge times, independent readings, reviewer decisions and all outstanding holds. Reconcile the current list with the physical scans.
- [ ] Ask [Adam](05-adam.md) to compare all five refreshed station rows with source visits and stops.
- [ ] Ask [Mahmoud](06-mahmoud.md) to confirm disjoint IDs, staffing, blank supply, a timed setup trial, preparation queue, gauge readiness and the customer deadline.

## Five oral questions

1. **Why did 293 packed become 249 eligible?** Forty-four packed passes needed confirmation.
2. **Why keep 155 for 0326?** It explains the first verdict and rank. The independent 165 blocks release.
3. **Why explicitly roll back?** The failed insert leaves the earlier delete pending.
4. **Can a list of 250 still be wrong?** Yes. Check every ID against both the approved list and current eligibility.
5. **What does the log prove?** It records selected app events for the session. Direct SQL edits can bypass it.

Before drafting a portfolio entry, identify what you personally did and what teammates or AI assisted with. Which release decision did you make? Which failure was hardest to diagnose? What before-and-after evidence did you inspect yourself?

**Go for the simulated 250, hold the promise of 350.** If the minute-390 reference cannot be verified and only minute 360 is trusted, stop pickup one too. Only 230 listed IDs would still be eligible.
