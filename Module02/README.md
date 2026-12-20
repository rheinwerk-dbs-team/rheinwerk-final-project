# Module 2 — Traceability and quality

## Learning Goals

These project goals apply the [course module](https://github.com/iotempire/iotempire-teaching/blob/main/full-classes/hsbi-databases-10d/modules/02-data-contracts-and-legacy-schemas.md). Each task title opens the corresponding implementation or evidence.

<a id="lg1"></a>
### LG1 — Relationships

Use primary, foreign and unique keys to follow a housing.

**Evidence** · [Task 1 — Read the ER diagram](../docs/media/module-02-erd.png) · [Inspect the quality schema](../pilot/quality.sql)

<a id="lg2"></a>
### LG2 — Traceability

Preserve pending tests across the full population.

**Evidence** · [Task 2 — Export all three traces](../evidence/part-2/export.sql) · [Inspect the 603 specimens](../evidence/part-2/results/specimen_results.csv)

<a id="lg3"></a>
### LG3 — Incident scope

Join the measurement window to the packing decision.

**Evidence** · [Task 3 — Reconcile the 52 inspections](check.sql) · [Check the affected IDs](../presentation/fair/evidence/quality-window.csv)

## Module overview

**Which boxes did the gauge alert affect?**

The product revision sets the test limits. A specimen links a measured value to a test and, for production, to a unique part. The composite operation key (part_id, station) records one visit per station for this model. A LEFT JOIN preserves parts with a missing reading or packing event.

The last reliable check was at minute 390. The interval (23,400, 27,000] seconds contains 52 fit inspections. Seven already failed and one was still packing. Holding the other 44 leaves 249 eligible. The gauge incident and independent readings are simulated.

**Lyon** · Pitch screens 2 and 4 · [Technical walkthrough](../docs/review/02-lyon.md) · [Supporting material](../docs/MODULE-02-TRACEABILITY.md)

## Reproduce the work

Start with the [repository setup](../README.md#setup) and run from the project root. Use fresh output directories for new runs.

```powershell
python pilot/pilot.py trace my-pilot/pilot.db proto-02
python pilot/pilot.py trace my-pilot/pilot.db pilot-0600
```

Open [the module query](check.sql) against the exported pitch database. Compare with [the expected rows](expected.json). The [project verifier](../verify.py) runs this comparison automatically.

## Evidence and reflection

[Verification results](../docs/module-checks.txt) · [Reflection 2](../Reflections/ref2.md) · [All modules](../README.md#modules)
