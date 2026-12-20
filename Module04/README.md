# Module 4 — Integrity, transactions and action history

## Learning Goals

These project goals apply the [course module](https://github.com/iotempire/iotempire-teaching/blob/main/full-classes/hsbi-databases-10d/modules/04-integrity-constraints-and-triggers.md). Each task title opens the corresponding implementation or evidence.

<a id="lg1"></a>
### LG1 — Eligibility

Check each scan against the current quality decision.

**Evidence** · [Task 1 — Inspect release_gate](../presentation/fair/source/dispatch.sql) · [Check the manifest](check.sql)

<a id="lg2"></a>
### LG2 — Atomicity

Test an interrupted swap and verify exact membership.

**Evidence** · [Task 2 — Run the dispatch tests](../docs/review/check_dispatch.py) · [Inspect the approved IDs](../presentation/fair/evidence/first-250.csv)

<a id="lg3"></a>
### LG3 — Action history

Record changes in order and reject an incomplete or stale pickup at sign-off.

**Evidence** · [Task 3 — Create the audit triggers](../Module04/actions.sql) · [Test rollback and sign-off](../Module04/check.py)

## Module overview

**Could a passing sticker put a rejected housing on the truck?**

QC-02 measured 0329 at 84 µm and 0326 at 165 µm. Only 0329 passed the inclusive 80–160 µm limit and received approval. The other 42 packed units stay on hold. The original measurements remain available.

The test removes 0329 and tries to insert 0326. The trigger aborts that insert. The application explicitly rolls back the transaction to restore 0329. The test compares every ID because a count of 250 could hide a substitution.

**Gaber** · Pitch screens 4 and 5 · [Technical walkthrough](../docs/review/04-gaber.md) · [Supporting material](../docs/review/verification.md)

## Reproduce the work

Start with the [repository setup](../README.md#setup) and run from the project root. Use fresh output directories for new runs.

```powershell
python Module04/check.py "$snapshot"
python docs/review/check_dispatch.py "$snapshot"
```

Open [the module query](check.sql) against the exported pitch database. Compare with [the expected rows](expected.json). The [project verifier](../verify.py) runs this comparison automatically.

## Evidence and reflection

[Verification results](../docs/module-checks.txt) · [Reflection 4](../Reflections/ref4.md) · [All modules](../README.md#modules)
