# RheinWerk Components: Project Hub

This is the shared project hub. Each member can link to it from their own portfolio and describe their contribution. The project uses fictional company details, specifications, and records.

## The question

RheinWerk needs 600 accepted aluminium housings per 450-minute shift on its existing line. Which change should the team test first, and does it reach 600?

[Read the full storyline, from the contract through the production decision](STORYLINE.md).

## Shared code

- [Pilot generator, loader and report](../pilot/pilot.py)
- [Production schema](../pilot/schema.sql) and [quality views](../pilot/quality.sql)

## Run the verified baseline

Run from the repo root with Python 3.14 (the standard library is enough):

```
python pilot/pilot.py generate my-pilot --seed 42
python pilot/pilot.py load my-pilot my-pilot/pilot.db
python pilot/pilot.py report my-pilot/pilot.db
python pilot/pilot.py trace my-pilot/pilot.db proto-02
python pilot/pilot.py trace my-pilot/pilot.db pilot-0001
```

## Verified baseline (seed 42, shift pilot-01)

These numbers came from running the code above. They were checked on Python 3.13.

| Measure | Value |
| --- | --- |
| Released | 600 |
| Accepted (passed tests and packed by cutoff) | 293 |
| Rejected (failed inspection) | 79 |
| Unfinished at cutoff | 228 |
| Shortfall against 600 | 307 |
| Parts waiting at machining | 226 (plus 1 in process) |
| Average machining wait | 84.59 min |
| Machining downtime | 14.0 min |
| Inspection failure rate | 79 / 373 = 21.2% |

Check: 293 + 79 + 228 = 600.

## Rules that everyone uses

- A part is accepted only if it passes all required tests and finishes packing by the cutoff.
- Limits are inclusive: width 49,900 to 50,100 µm, fit clearance 80 to 160 µm (revision housing-A).
- Prototype specimens are kept out of the production counts.

## Technical modules

The [portfolio index](../README.md#modules) links to the technical tasks. The [nine-screen playbook](PRESENTATION-PLAYBOOK.md) maps two speakers to the current pitch.

## Module 3

[Ranking and bottleneck](../Module03/README.md) · 226 waiting at machining, 84.59 minutes average wait.

## Module 4

[Integrity and dispatch](../Module04/README.md) · The independent check cleared 0329. The failed substitution left the original 250 IDs intact.

## Module 5

[Reporting copy](../Module05/README.md) · 2,240 visits yield five station rows.

## Module 6a

[History](../Module06a/README.md) · SQLite and DuckDB agree on 120 baseline shifts.

## Module 6b

[Storage and trials](../Module06b/README.md) · Shorter stops produced 298 and faster machining produced 459 in the original one-shift trials. The best falls 141 short of 600.

## Remaining work

The current plan clears 250 now and proposes a staffed second shift for 350. Validate the 15-second setup transfer, preparation queue, staffing, blanks and gauge before promising a pickup.
