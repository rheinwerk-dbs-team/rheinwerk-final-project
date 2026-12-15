# Part 7 · Storage choice and pilot decision

Mahmoud Hussein · Module 6b · [Slides 13–14](../../presentation/parts-6-7/Parts6-7-deck.pdf)

## Run the demo

From the repository root with Python 3.14 and a fresh output directory:

```sh
python3.14 pilot/production_trials.py my-pilot-part-7
```

The [SQLite lookup](lookup.txt) binds `pilot-0001` as a query parameter and uses the specimen key index to find part 1 and revision `housing-A`. A separate trace lists its station visits and shows a failed fit test at 183 µm against a 160 µm upper limit. Keep SQLite for part lookups, writes and this pilot's reporting workload. Use Parquet for a portable historical export when needed. [Storage measurements](../part-6/benchmark.txt)

## Compare the trials

Every scenario uses seed 42, 600 releases at 45-second intervals, a 450-minute cutoff and the same width and fit limits. The script checks the shared release and specification records and confirms identical values for every reading seen in both the baseline and a trial. Acceptance requires a pass on both required tests and packing by cutoff.

- **Trial A** subtracts 25 seconds from each original machining draw, producing a 37–53 s range. Both original stops stay in place.
- **Trial B** keeps 62–78 s machining and halves the fixture stops from 6 and 8 minutes to 3 and 4 minutes. The stop start times stay fixed.

| Scenario | Accepted | Rejected | Unfinished | Waiting at machining | Failures / tested | Downtime | Gap to 600 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Baseline | 293 | 79 | 228 | 226 | 79 / 373 | 14 min | 307 |
| A · Faster machining | 459 | 116 | 25 | 22 | 116 / 576 | 14 min | 141 |
| B · Shorter stops | 298 | 80 | 222 | 220 | 80 / 378 | 7 min | 302 |

Validate faster machining first. It adds 166 accepted housings while the queue at machining falls from 226 to 22. No other station has a waiting queue at cutoff in Trial A. The failures per tested part are 20.1% in Trial A and 21.2% in the baseline. The trial changes which parts reach inspection, so the rate is an observed outcome under the same test rules. We’re still 141 parts short. I’d run the faster trial again and check whether fit failures or late releases are holding us back.

[Exact settings](settings.json) · [Trial results](trial-results.csv) · [Station breakdown](stations.csv) · [Complete demo run](demo.txt)
