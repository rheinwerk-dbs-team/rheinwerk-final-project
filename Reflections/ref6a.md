# Reflection 6a — DuckDB and Parquet history

**Was the machining queue a one-off result?**

Every simulated shift ended with between 222 and 231 housings waiting at machining. The five grouped totals agreed across both engines. These baseline runs use the original process.

## What the evidence changes

Parquet used 4,777 bytes versus 32,768 for SQLite. On this small history SQLite read the grouped results in a median 0.197 ms and DuckDB took 0.906 ms. The separate export cost was 379.36 ms. Keep Parquet for a portable snapshot and SQLite for this small local workload.

[Module 6a](../Module06a/README.md) · [Check the result](../Module06a/check.sql) · [Worked example](../docs/review/06-mahmoud.md)
