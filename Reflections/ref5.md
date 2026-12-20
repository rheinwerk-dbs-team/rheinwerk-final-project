# Reflection 5 — Normalization and reporting

**How can the dashboard count visits without counting each test twice?**

The five report rows account for 2,240 visits across 600 parts. The separate SQLite copy enforces arrivals = finished + waiting + active. A failed refresh restores the previous rows.

## What the evidence changes

The measured median live read took 1.412 ms, the copy took 0.022 ms and a refresh took 5.252 ms. For repeated reads the copy can pay off. For a release decision use the current operational records because a cached count can go stale.

[Module 5](../Module05/README.md) · [Check the result](../Module05/check.sql) · [Worked example](../docs/review/05-adam.md)
