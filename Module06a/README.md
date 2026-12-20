# Module 6a — DuckDB and Parquet history

## Learning Goals

These project goals apply the [course module](https://github.com/iotempire/iotempire-teaching/blob/main/full-classes/hsbi-databases-10d/modules/06a-duckdb-analytical-engine.md). Each task title opens the corresponding implementation or evidence.

<a id="lg1"></a>
### LG1 — History

Rebuild 120 shifts from the verified station format.

**Evidence** · [Task 1 — Generate history](../pilot/reporting_history.py) · [Inspect the station totals](../evidence/part-6/station-totals.csv)

<a id="lg2"></a>
### LG2 — Equivalence

Check ordered rows before comparing grouped results.

**Evidence** · [Task 2 — Verify the historical queue](check.sql) · [Compare SQLite and Parquet](../docs/review/verify.py)

<a id="lg3"></a>
### LG3 — Measurement

Separate storage, export time and query latency.

**Evidence** · [Task 3 — Read the engine comparison](../evidence/part-6/comparison.csv) · [Inspect the plans](../evidence/part-6/benchmark.txt)

## Module overview

**Was the machining queue a one-off result?**

Export the same eight station fields to compressed Parquet. DuckDB reads each row in a fixed order for comparison with SQLite before grouping by station. The 120 baseline simulations produce 600 station rows.

Every simulated shift ended with between 222 and 231 housings waiting at machining. The five grouped totals agreed across both engines. These baseline runs use the original process.

**Mahmoud** · Pitch screen 9 · [Technical walkthrough](../docs/review/06-mahmoud.md) · [Supporting material](../presentation/parts-6-7/Parts6-7-deck.pdf)

## Reproduce the work

Start with the [repository setup](../README.md#setup) and run from the project root. Use fresh output directories for new runs.

```powershell
python -m pip install -r pilot/requirements-part-6.txt
python pilot/reporting_history.py my-pilot-history --shifts 120
```

Open [the module query](check.sql) against the exported pitch database. Compare with [the expected rows](expected.json). The [project verifier](../verify.py) runs this comparison automatically.

## Evidence and reflection

[Verification results](../docs/module-checks.txt) · [Reflection 6a](../Reflections/ref6a.md) · [All modules](../README.md#modules)
