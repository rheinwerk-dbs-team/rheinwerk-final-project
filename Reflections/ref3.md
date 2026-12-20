# Reflection 3 — Priority, queues and query plans

**Which housings need another measurement first, and where does the line slow down?**

At machining, 373 finished, 226 waited and one was active. Another housing was in packing. The 3,045,114 accumulated waiting seconds divided by all 600 arrivals give 84.59 minutes. A 62–78 second machine cycle cannot sustain one arrival every 45 seconds.

## What the evidence changes

On the recorded 120-shift benchmark an index on part(shift_id) changed the access plan and reduced median query time from 4.187 to 1.387 ms. Faster SQL helps the analyst spot a queue. Only a process change can reduce the physical wait.

[Module 3](../Module03/README.md) · [Check the result](../Module03/check.sql) · [Worked example](../docs/review/03-mohamed.md)
