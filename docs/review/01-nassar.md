# Module 1 · Mohamed Nassar · Reproducing the pilot

**Can we trust the starting numbers?** Yes, for this simulated shift. Seed 42 reproduces **293 accepted, 79 rejected and 228 unfinished** out of 600 releases. The line missed its target by 307. The gauge alert later leaves just **249** immediately eligible for pickup. That distinction matters when someone asks how many boxes can go.

[Project walkthrough and data dictionary](README.md) · [Quality and release](02-lyon.md) · [Station analysis](03-mohamed.md)

## Follow one part through the pipeline

Use the integrated [pilot.py](../../presentation/fair/source/pilot/pilot.py) at `84f24d9`. All times below are seconds from shift start unless the sample is a prototype.

| Input | Step | Output and check | Next user |
| --- | --- | --- | --- |
| Seed, station times, stops and limits | `shift_rows`, then `generate` | Eight CSVs. Compare two fresh runs with the same code and seed. | Importer |
| CSVs | `read_rows`, `load`, `validate_quality` | One SQLite pilot. Check exact headers, row lengths, references and measurement times. Replay the input. | Lyon and Mohamed |
| Part, tests and packing visits | `production_counts` and `report` | Count one outcome per release. Check the three categories sum to 600. | Production and planning |
| Specimen ID | `trace` | Match tests to limits and visits to the part. Compare a reject with a waiting part. | Quality |

The [eight input files](../../evidence/part-1/pilot-data) contain these examples. Row counts exclude headers.

| CSV | Rows | One row explained |
| --- | ---: | --- |
| `shift` | 1 | `pilot-01` is synthetic, runs 27,000 s, targets 600 and uses seed 42. |
| `part` | 600 | Part 1 entered `pilot-01` at 0 s. Part 2 followed at 45 s. |
| `operation` | 2,240 | Part 1 reached and started machining at 24 s and finished at 86 s. |
| `downtime` | 2 | Stop 1 blocked machining for a fixture adjustment from 7,200 to 7,560 s. |
| `product_revision` | 1 | `housing-A` identifies the aluminium housing design. |
| `test_spec` | 2 | Fit on `housing-A` must be 80–160 µm inclusive. |
| `specimen` | 603 | `pilot-0001` links revision A to part 1. Three prototype rows lack production part IDs. |
| `test_measurement` | 751 | At 143 s, `pilot-0001` measured 183 µm for fit. The file contains 746 pilot readings and five prototype readings. |

Python generates the 183 µm reading and ends that part’s route before packing. SQLite independently derives **fail** by comparing 183 with 160 in [quality.sql](../../presentation/fair/source/pilot/quality.sql). The generator uses separate random streams for fit and for cycle times and width. A fixed seed lets us replay the draws under the same implementation. Only a field study could validate these assumptions.

## Reproduce the baseline

Run from the repository root in PowerShell with Python 3.14 installed. The launcher resolves the executable once. Use a new directory each time because `generate` refuses to overwrite inputs.

```powershell
$python = py -3.14 -c "import sys; print(sys.executable)"
$pilot = ".\presentation\fair\source\pilot\pilot.py"
$run = Join-Path ([IO.Path]::GetTempPath()) ([guid]::NewGuid().ToString())
$csv = Join-Path $run "inputs"
$db = Join-Path $run "pilot.db"
& $python $pilot generate $csv --seed 42
& $python $pilot load $csv $db
& $python $pilot load $csv $db
& $python $pilot report $db
& $python $pilot trace $db pilot-0001
& $python $pilot trace $db pilot-0600
```

The [schema](../../presentation/fair/source/pilot/schema.sql) still defines the older width-only `inspection` table. It stays empty in this eight-file format. Use `test_measurement` and the quality views. The baseline database lacks dispatch and scenario tables.

**Replay.** The loader reads the files first, converts numeric blanks to `NULL`, enables foreign keys and begins an immediate transaction. It inserts rows into a fresh pilot and checks for both required specifications, a specimen per part and pilot readings from inspection completion through cutoff. With a shift already present, it checks the format and compares each table’s sorted rows with the parsed input, including multiplicity. A reordered but otherwise identical set of rows can pass. On an exact match it prints [“Identical import verified. No rows added.”](../../evidence/part-1/proof/replay.txt) Changed records cause an error. Use a fresh database for different data.

**Failure exercise.** Continue in the same shell. Corrupt only a disposable copy by appending a row missing its release time.

```powershell
$bad = Join-Path $run "malformed"
Copy-Item -Path $csv -Destination $bad -Recurse
Add-Content -Path (Join-Path $bad "part.csv") -Value "601,pilot-01" -Encoding ASCII
& $python $pilot load $bad (Join-Path $run "malformed.db")
if ($LASTEXITCODE -eq 0) { throw "Malformed row was accepted" }
```

**Checked during review.** On Python 3.14.10 the generator matched all eight saved CSVs byte for byte. The second import added nothing. A missing field failed before database creation on line 602. A changed release time failed replay, and an unknown shift ID in a fresh import triggered a foreign key error and rolled back the schema and data. These tests ran through Python on Linux. The PowerShell examples still need a Windows run.

## Account for all 600

The [report](../../presentation/fair/source/evidence/part-1/report-pilot-01.txt) starts from parts released before 27,000 s. Of 373 completed inspections, 79 failed and 294 passed. Part 373 passed at 26,987 s and was still packing at cutoff. That leaves 293 passes packed by 27,000 s inclusive. The other 227 parts had yet to finish machining. Hence **293 + 79 + (1 + 227) = 600**.

Run these checks read-only on the baseline. The [full audit](../../presentation/fair/source/pilot/traceability-audit.sql) also checks for missing specimens and splits outcomes by phase.

```sql
PRAGMA foreign_key_check;

SELECT station, COUNT(*) AS unfinished,
       SUM(started_s IS NULL) AS waiting,
       SUM(started_s IS NOT NULL) AS active
FROM operation WHERE finished_s IS NULL GROUP BY station;

SELECT station, arrived_s, started_s, finished_s
FROM operation WHERE part_id = 600 ORDER BY arrived_s;
```

Expect no broken references. Machining has 226 waiting and one active (374). Packing has one active (373). The [older proof](../../evidence/part-1/proof/row-counts-and-checks.txt) labels all 227 unfinished machining visits as waiting. The [station query](../../presentation/fair/source/pilot/station_report.sql) correctly distinguishes missing starts from missing finishes.

In the [offline pitch](../../presentation/fair/README.md), open **6 → E**, then **D → Waiting · 0600**. Preparation took 26,955–26,986 s. Machining arrival was 26,986 s, with start and finish both missing. Its wait was 14 s at cutoff. Press Escape to return. For ingestion questions, **1 → E** runs this [query](../../presentation/fair/source/evidence.js) on the integrated database.

```sql
SELECT COUNT(*) AS released, SUM(packed) AS packed,
       SUM(original_quality='fail') AS rejected
FROM release_check WHERE phase='pilot';
```

Expect 600, 293 and 79 even after rechecks. These fields preserve the original outcomes.

## Troubleshooting and handoff

- [ ] **Generation** — compare the seed, revision, stops and [two sets of hashes](../../evidence/part-1/proof) before debugging SQL. If Git converted line endings, compare parsed rows too.
- [ ] **Import** — check the eight counts above, replay and run the audit. Expect zero missing specimens and zero broken references.
- [ ] **Query** — count pilot parts once each. Check for prototypes or duplicated rows from joining two readings to each visit.
- [ ] **Cutoff** — confirm releases and starts are strictly before 27,000 s, and finishes may equal it. Trace 373, 374 and 600.
- [ ] Give [Lyon](02-lyon.md) the revision, limits, specimens, readings, inspection and packing times. The 44 affected packed passes reduce 293 to 249 pending rechecks.
- [ ] Give [Mohamed, the process analyst](03-mohamed.md) the shift, release times, visits with missing timestamps preserved and both stops.

## Five oral questions

1. **Why 603 specimens?** Three are design samples without production parts.
2. **Why 751 readings?** 373 inspected parts × two tests, plus five prototype readings.
3. **What prevents a duplicate replay?** The existing-shift path compares all input rows before accepting an identical import without inserts.
4. **Why is 373 unfinished?** Passing inspection satisfies only one of the two acceptance conditions.
5. **What does seed 42 establish?** Reproducibility for this model. Real station times still need measurement.

**Personal reflection.** What did you personally implement or check, and where did teammates or AI help? Before drafting a portfolio entry, record your own evidence for each question.

- Which cutoff or counting rule did you choose, and why?
- Which mismatch was hardest to isolate?
- Which command and output convinced you that replay worked?

**Try one question aloud.** How would you show from the timestamps that part 600 is waiting while 374 is active?
