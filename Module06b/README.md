# Module 6b — Storage decisions and recovery trials

## Learning Goals

These project goals apply the [course module](https://github.com/iotempire/iotempire-teaching/blob/main/full-classes/hsbi-databases-10d/modules/06b-polyglot-persistence.md). Each task title opens the corresponding implementation or evidence.

<a id="lg1"></a>
### LG1 — Storage and concurrency

Compare a keyed JSON record with SQLite reader and writer behavior.

**Evidence** · [Task 1 — Test two connections](../Module06b/storage.py) · [Inspect the keyed lookup](../evidence/part-7/lookup.txt)

<a id="lg2"></a>
### LG2 — Controlled trials

Change one input at a time against the seed-42 baseline.

**Evidence** · [Task 2 — Run the single-shift alternatives](../pilot/production_trials.py) · [Compare gaps to 600](../evidence/part-7/trial-results.csv)

<a id="lg3"></a>
### LG3 — Recovery decision

Compare 500 paired scenarios per option and verify distinct pickup IDs.

**Evidence** · [Task 3 — Inspect the capacity model](../presentation/fair/source/pilot/capacity.py) · [Count successes](check.sql)

<a id="lg4"></a>
### LG4 — Validation

Separate proposed deliveries from the approved pickup.

**Evidence** · [Task 4 — Review the 350 proposed IDs](../presentation/fair/evidence/proposed-next-350.csv) · [Verify non-overlap](../docs/review/verify.py)

## Module overview

**Can a second staffed shift deliver 350 more without buying a machine?**

The original single-shift trials shortened every machining cycle by 25 seconds or halved stop time. They produced 459 or 298 accepted units, both short of 600. The recovery experiment instead starts from the actual simulated backlog and charges each second saved at machining to preparation.

Move the job-ticket check and staging while the previous part runs. Preparation takes 27.05 seconds on average against a 45-second interval. The 17.95-second gap motivates five-second steps through 15. The longest preparation could become 46 seconds, so check both queues.

**Mahmoud** · Pitch screens 7–9 · [Technical walkthrough](../docs/review/06-mahmoud.md) · [Supporting material](../presentation/parts-6-7/Parts6-7-deck.pdf)

## Reproduce the work

Start with the [repository setup](../README.md#setup) and run from the project root. Use fresh output directories for new runs.

```powershell
python Module06b/storage.py
python pilot/production_trials.py my-pilot-trials
python verify.py "$snapshot" --rebuild
```

Open [the module query](check.sql) against the exported pitch database. Compare with [the expected rows](expected.json). The [project verifier](../verify.py) runs this comparison automatically.

## Evidence and reflection

[Verification results](../docs/module-checks.txt) · [Reflection 6b](../Reflections/ref6b.md) · [All modules](../README.md#modules)
