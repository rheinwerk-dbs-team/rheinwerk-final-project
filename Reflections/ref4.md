# Reflection 4 — Integrity, transactions and action history

**Could a passing sticker put a rejected housing on the truck?**

The test removes 0329 and tries to insert 0326. The trigger aborts that insert. The application explicitly rolls back the transaction to restore 0329. The test compares every ID because a count of 250 could hide a substitution.

## What the evidence changes

A later change to the incident can invalidate an earlier scan. Extending the window to minute 360 affects 20 listed IDs. The separate sign-off test checks eligibility again. The action log also rolls back with a rejected batch. Both additions run in a private copy and leave the pitch untouched.

[Module 4](../Module04/README.md) · [Check the result](../Module04/check.sql) · [Worked example](../docs/review/04-gaber.md)
