# Module 3 — Priority, queues and query plans

## Learning Goals

These project goals apply the [course module](https://github.com/iotempire/iotempire-teaching/blob/main/full-classes/hsbi-databases-10d/modules/03-llm-assisted-sql-and-query-profiling.md). Each task title opens the corresponding implementation or evidence.

<a id="lg1"></a>
### LG1 — Ranking

Resolve ties deterministically with ROW_NUMBER and the original fit margin.

**Evidence** · [Task 1 — Inspect the first three priorities](check.sql) · [Read the ranking view](../presentation/fair/source/dispatch.sql)

<a id="lg2"></a>
### LG2 — Aggregation

Distinguish a missing start from an unfinished operation.

**Evidence** · [Task 2 — Compare all five stations](../pilot/bottleneck.sql) · [Inspect the report](../evidence/part-3/report.txt)

<a id="lg3"></a>
### LG3 — Index experiment

Bind the shift parameter and compare the same results before and after indexing.

**Evidence** · [Task 3 — Run the benchmark](../pilot/bottleneck.py) · [Compare plans and medians](../evidence/part-3/benchmark.txt)

## Module overview

**Which housings need another measurement first, and where does the line slow down?**

Rank the smallest distance to either fit limit. The margin for 0329 at 81 µm is 1. Both 0326 and 0365 had a margin of 5. The earlier inspection at 23,737 seconds wins over 26,443. ID breaks any remaining tie. This rule uses only the original readings.

At machining, 373 finished, 226 waited and one was active. Another housing was in packing. The 3,045,114 accumulated waiting seconds divided by all 600 arrivals give 84.59 minutes. A 62–78 second machine cycle cannot sustain one arrival every 45 seconds.

**Mohamed** · Pitch screens 3, 6 and 7 · [Technical walkthrough](../docs/review/03-mohamed.md) · [Supporting material](../presentation/part-3/Part3-deck.pdf)

## Reproduce the work

Start with the [repository setup](../README.md#setup) and run from the project root. Use fresh output directories for new runs.

```powershell
python pilot/bottleneck.py report my-pilot/pilot.db pilot-01
python pilot/bottleneck.py benchmark
```

Open [the module query](check.sql) against the exported pitch database. Compare with [the expected rows](expected.json). The [project verifier](../verify.py) runs this comparison automatically.

## Evidence and reflection

[Verification results](../docs/module-checks.txt) · [Reflection 3](../Reflections/ref3.md) · [All modules](../README.md#modules)
