# Module 1 — Synthetic data and SQLite

## Learning Goals

These project goals apply the [course module](https://github.com/iotempire/iotempire-teaching/blob/main/full-classes/hsbi-databases-10d/modules/01-introduction-and-local-first.md). Each task title opens the corresponding implementation or evidence.

<a id="lg1"></a>
### LG1 — Generation

Generate eight related CSV files and distinguish IDs from measurements.

**Evidence** · [Task 1 — Generate the pilot](../pilot/pilot.py) · [Inspect the inputs](../evidence/part-1/pilot-data)

<a id="lg2"></a>
### LG2 — Replay

Load the same files twice and check table contents.

**Evidence** · [Task 2 — Verify import replay](../evidence/part-1/proof/replay.txt) · [Compare two runs](../evidence/part-1/proof/reproducibility.txt)

<a id="lg3"></a>
### LG3 — Reconciliation

Explain the difference between finished, rejected and unfinished.

**Evidence** · [Task 3 — Count the shift](check.sql) · [Read the baseline](../evidence/part-1/report-pilot-01.txt)

## Module overview

**Can we reproduce the first shift?**

Python draws one set of durations and measurements from seed 42. A blank enters every 45 seconds. Each operation records arrival, start and finish in seconds from shift start. An empty start means the housing is still waiting at the 27,000-second cutoff.

The 600 releases reconcile exactly. There were 293 packed passes, 79 failed inspections and 228 unfinished housings. Three prototypes have their own test history outside this count.

**Mohamed Nassar** · Pitch screen 1 · [Technical walkthrough](../docs/review/01-nassar.md) · [Supporting material](../presentation/part-1/Part1-deck.pdf)

## Reproduce the work

Start with the [repository setup](../README.md#setup) and run from the project root. Use fresh output directories for new runs.

```powershell
python pilot/pilot.py report my-pilot/pilot.db
```

Open [the module query](check.sql) against the exported pitch database. Compare with [the expected rows](expected.json). The [project verifier](../verify.py) runs this comparison automatically.

## Evidence and reflection

[Verification results](../docs/module-checks.txt) · [Reflection 1](../Reflections/ref1.md) · [All modules](../README.md#modules)
