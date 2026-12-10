# Module 2 — Part History and Quality Data

Lyon presents slides 3 and 4. In Module 1, Nassar shows that the pilot delivered 293 accepted housings out of 600. In Module 2, we open individual records to explain why an individual housing might be rejected or still unfinished when the shift ends. The SQLite schema and `trace` command are already in the team repo.

[Open all Module 2 files](../evidence/part-2) · [ER diagram](media/module-02-erd.png) · [Run the demo](#run-the-demo)

## Slide 3 — Part History and Quality Data

Follow the IDs from the station history on the production side to the inspection readings and limits on the quality side. [Download the diagram for the slide](media/module-02-erd.png).

```mermaid
erDiagram
    direction LR
    shift ||..o{ part : releases
    shift ||..o{ downtime : records
    part ||--o{ operation : visits
    part o|..o| specimen : "links by part_id"
    product_revision ||--o{ test_spec : defines
    product_revision ||..o{ specimen : "identifies design"
    specimen ||--o{ test_measurement : "has readings"
    test_spec ||..o{ test_measurement : "supplies limits"

    shift {
        text shift_id PK
        int duration_s
        int target
        int seed
        text source
    }
    part {
        int part_id PK
        text shift_id FK
        int released_s
    }
    operation {
        int part_id PK, FK
        text station PK
        int arrived_s
        int started_s
        int finished_s
    }
    downtime {
        int stop_id PK
        text shift_id FK
        text station
        int starts_s
        int ends_s
        text reason
    }
    product_revision {
        text revision_id PK
        text product_name
    }
    test_spec {
        text revision_id PK, FK
        text test_code PK
        text unit
        int lower_limit
        int upper_limit
    }
    specimen {
        text specimen_id PK
        text revision_id FK
        text phase
        int part_id FK, UK
    }
    test_measurement {
        text specimen_id PK, FK
        text test_code PK, FK
        text revision_id FK
        int measured_s
        int value
    }

    classDef production fill:#edf5ff,stroke:#37649b,color:#12243e
    classDef quality fill:#e7f7ef,stroke:#288264,color:#11382c
    class shift,part,operation,downtime production
    class product_revision,test_spec,specimen,test_measurement quality
```

Blue tables track production and green tables track quality. The diagram shows the tables used by the seed 42 pilot. `PK` identifies a row, `FK` links to another table, and `UK` means the linked part ID is unique. One shift can have many parts and one part can have several station operations. A pilot specimen links to exactly one `part` and the loader checks that every pilot part has a specimen. A prototype specimen has no `part_id`.

Each reading links to a specimen through `specimen_id` and `revision_id`. The pair `revision_id` and `test_code` links it to the limits for that test on the correct revision. For example, the `fit` reading for `pilot-0001` belongs to the limits for `housing-A`, and that specimen's `part_id` leads back to the preparation, machining, assembly, and inspection records for part `1`. [Quality SQL](../pilot/quality.sql) · [Production schema](../pilot/schema.sql)

### Where the quality data comes from

The Python generator defines `housing-A` and writes the fictional width and fit limits to `test_spec.csv`. For the three prototypes, the example readings are set in the generator. One prototype has a width reading and is still waiting for a fit reading.

For pilot housings, the generator simulates width and fit using the seed. It stores both readings in `test_measurement.csv` when a part finishes inspection. It writes one row in `specimen.csv` for every released part, including parts that are still waiting in the line at cutoff. In the seed 42 run, 373 pilot housings completed inspection, so the file contains **746 pilot readings plus 5 prototype readings**. [Generator](../pilot/pilot.py) · [Seed 42 measurement CSV](../evidence/part-1/pilot-data/test_measurement.csv)

## Slide 4 — Prototype and Pilot Testing

Use the **prototype** examples to show that the design has two independent checks. Use the **pilot** examples to show which stages a production part reached and whether it was inspected. The `test_outcome` view uses a `LEFT JOIN` to keep tests with missing readings visible. `specimen_outcome` returns **fail** when any test fails, **pending** when a reading is missing and no test has failed, and **pass** when all required tests pass. Production acceptance also requires packing by cutoff.

| Trace | What to point out |
| --- | --- |
| `proto-01` | Width 49,900 µm and fit 160 µm both pass. The limits are inclusive. |
| `proto-02` | Width 50,020 µm passes. Fit 171 µm exceeds the 160 µm limit, so the specimen fails. |
| `proto-03` | Width passes and the fit reading is still pending. |
| `pilot-0001` | The housing reached inspection and failed fit at 183 µm. Its route ends at inspection. |
| `pilot-0600` | The housing finished preparation, arrived at machining at 26,986 seconds and was still queued at cutoff. Both tests are pending. |

## Run the demo

### 1. Build the pilot database

Run the commands from the team repo root with Python 3.14. Use a fresh folder name for a new build. If Nassar already built the seed 42 pilot in Module 1, use his database path in the trace and audit commands. On Windows, `py -3.14` also works if your Python launcher has that version installed.

```text
python pilot/pilot.py generate my-pilot-module-2 --seed 42
python pilot/pilot.py load my-pilot-module-2 my-pilot-module-2/pilot.db
```

### 2. Show the diagram and two quality files

On slide 3, start at `part`, point to `specimen.part_id` to show the link to quality, then follow `specimen_id` into `test_measurement`. Point to `test_spec` to explain where the limits come from. On PowerShell, show the limits and just the two readings for one housing.

```powershell
Get-Content .\my-pilot-module-2\test_spec.csv
Import-Csv .\my-pilot-module-2\test_measurement.csv |
    Where-Object specimen_id -eq 'pilot-0001' |
    Format-Table specimen_id, test_code, value
```

Use the `housing-A` fit range of **80 to 160 µm** and compare it with the simulated reading of **183 µm**. The revision and test code tell SQLite which limit to apply. [ER diagram for slide 3](media/module-02-erd.png) · [Test limits CSV](../evidence/part-1/pilot-data/test_spec.csv) · [Test measurements CSV](../evidence/part-1/pilot-data/test_measurement.csv)

### 3. Trace three records

On slide 4, show a prototype that failed fit, a production part that reached inspection and was rejected, and a production part that was still waiting at machining.

```text
python pilot/pilot.py trace my-pilot-module-2/pilot.db proto-02
python pilot/pilot.py trace my-pilot-module-2/pilot.db pilot-0001
python pilot/pilot.py trace my-pilot-module-2/pilot.db pilot-0600
```

Python runs the command and formats the output. SQLite reads the saved data, matches the test to its limit, and finds the station history. Pilot timestamps are seconds from shift start. Run the same command with `proto-01` to show both tests passing at the inclusive limits. [Trace implementation](../pilot/pilot.py) · [Saved prototype failure](../evidence/part-1/trace-proto-02.txt) · [Saved pilot failure](../evidence/part-1/trace-pilot-0001.txt)

### 4. Check the relationships with SQL

Run the audit from the repo root with the SQLite CLI. Point out the two zero counts for broken references and pilot parts without a specimen.

```text
sqlite3 -bail -readonly -header -column my-pilot-module-2/pilot.db ".read pilot/traceability-audit.sql"
```

The seed 42 audit found **600 parts linked to 2,240 station operations**, zero pilot parts missing a specimen, and zero foreign-key violations. Its phase breakdown shows how many specimens had complete, failed, or pending tests. [Audit SQL](../pilot/traceability-audit.sql)

| Phase | Specimens | Measurements | Pass | Fail | Pending |
| --- | ---: | ---: | ---: | ---: | ---: |
| Prototype | 3 | 5 | 1 | 1 | 1 |
| Pilot | 600 | 746 | 294 | 79 | 227 |

Of the 294 pilot housings that passed both tests, 293 finished packing by cutoff. One was still being packed.

In a disposable copy, SQLite rejected an attempt to attach a machining operation to an unknown part with `FOREIGN KEY constraint failed`. An out-of-tolerance reading such as `183 µm` is valid evidence that a housing failed inspection. An operation with an unknown part ID is a broken reference.

### Export all specimens

Run the export after building `my-pilot-module-2/pilot.db`. It writes three CSVs next to the database using the same quality views as `trace`.

```text
sqlite3 -bail -readonly my-pilot-module-2/pilot.db ".read evidence/part-2/export.sql"
```

[Browse the seed 42 exports and source files](../evidence/part-2).

**Handoff to Mohamed:** “This part was rejected after inspection, and this one was still waiting at machining. Now we’ll look at all 600 releases to see where work was held up across the shift.” [Project storyline](STORYLINE.md)
