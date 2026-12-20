# Module 5 — Normalization and reporting

## Learning Goals

These project goals apply the [course module](https://github.com/iotempire/iotempire-teaching/blob/main/full-classes/hsbi-databases-10d/modules/05-normalization-vs-denormalization.md). Each task title opens the corresponding implementation or evidence.

<a id="lg1"></a>
### LG1 — Dependencies

Distinguish keys for a part, a station visit and a test specification.

**Evidence** · [Task 1 — Inspect operational keys](../pilot/schema.sql) · [Inspect measurement keys](../pilot/quality.sql)

<a id="lg2"></a>
### LG2 — Aggregation

Avoid multiplying visits and downtime when creating a reporting copy.

**Evidence** · [Task 2 — Build five rows](../pilot/station_report.sql) · [Check the report](check.sql)

<a id="lg3"></a>
### LG3 — Refresh cost

Verify exact results before comparing refresh and read times.

**Evidence** · [Task 3 — Refresh and compare](../pilot/station_report.py) · [Inspect measured costs](../evidence/part-5/benchmark.txt)

## Module overview

**How can the dashboard count visits without counting each test twice?**

A single housing can have five station visits and two test results. Joining both sets by part alone could produce ten rows. Aggregate visits by station and stops separately before joining. The reporting copy has one row per (shift_id, station).

The five report rows account for 2,240 visits across 600 parts. The separate SQLite copy enforces arrivals = finished + waiting + active. A failed refresh restores the previous rows.

**Adam** · Pitch screen 9 · [Technical walkthrough](../docs/review/05-adam.md) · [Supporting material](../presentation/part-5/Part5-deck.pdf)

## Reproduce the work

Start with the [repository setup](../README.md#setup) and run from the project root. Use fresh output directories for new runs.

```powershell
python pilot/station_report.py my-pilot/pilot.db --benchmark
python -m unittest discover -s pilot -p test_station_report.py
```

Open [the module query](check.sql) against the exported pitch database. Compare with [the expected rows](expected.json). The [project verifier](../verify.py) runs this comparison automatically.

## Evidence and reflection

[Verification results](../docs/module-checks.txt) · [Reflection 5](../Reflections/ref5.md) · [All modules](../README.md#modules)
