# Module 2 — Part History and Quality Data

Lyon presents slides 3 and 4. In Module 1, Nassar shows that the pilot delivered 293 accepted housings out of 600. In Module 2, we open individual records to explain why an individual housing might be rejected or still unfinished when the shift ends. The SQLite schema and `trace` command are already in the team repo.

## Slide 3 — Part History and Quality Data

Show how the same specimen ID brings together the part's revision, the required tests and the readings. For a pilot specimen, the part ID also links to the operation history.

```mermaid
flowchart LR
    R[Product revision] --> T[Required tests and limits]
    R --> S[Specimen]
    S --> M[Test measurements]
    T --> M
    S -->|Pilot part ID| P[Production part]
    P --> O[Station operations]
```

- `product_revision` identifies `housing-A`. `test_spec` stores the width and fit limits for that revision. `test_measurement` stores each specimen's actual reading and when it was taken.
- `specimen` identifies the test piece and whether it is a prototype or pilot piece. Only a pilot specimen links to a production `part`. `operation` records arrival, start and finish at each station that part reached.
- `test_outcome` compares each reading with the correct limits. It uses a SQL `LEFT JOIN` so a required test with no reading still shows up as pending. `specimen_outcome` returns **fail** if any test fails, **pending** if a reading is missing and none has failed, and **pass** if all required tests pass. Production acceptance also requires packing by cutoff. [Quality SQL](../pilot/quality.sql) · [Baseline production schema](../pilot/schema.sql)

## Slide 4 — Prototype and Pilot Testing

Use the **prototype** examples to show that the design has two independent checks. Use the **pilot** examples to show which stages a production part reached and whether it was inspected. The numbers are synthetic.

| Trace | What to point out |
| --- | --- |
| `proto-01` | Width 49,900 µm and fit 160 µm both pass. The limits are inclusive. |
| `proto-02` | Width 50,020 µm passes. Fit 171 µm exceeds the 160 µm limit, so the specimen fails. |
| `proto-03` | Width passes and the fit reading is still pending. |
| `pilot-0001` | The housing reached inspection and failed fit at 183 µm. Its route ends at inspection. |
| `pilot-0600` | The housing finished preparation, arrived at machining at 26,986 seconds and was still queued at cutoff. Both tests are pending. |

## Run the demo

From the team repo root, use Python 3.14. Choose a fresh folder name for a new build, or skip the first two commands if Nassar already built the same pilot and you know the database path. On Windows, if `python` opens the Store, use `py -3.14` if the Python launcher can find your installation.

```text
python pilot/pilot.py generate my-pilot-module-2 --seed 42
python pilot/pilot.py load my-pilot-module-2 my-pilot-module-2/pilot.db
python pilot/pilot.py trace my-pilot-module-2/pilot.db proto-01
python pilot/pilot.py trace my-pilot-module-2/pilot.db proto-02
python pilot/pilot.py trace my-pilot-module-2/pilot.db pilot-0001
python pilot/pilot.py trace my-pilot-module-2/pilot.db pilot-0600
```

Python runs the command and formats the output. SQLite reads the saved data, matches the test to its limit, and finds the station history. Pilot timestamps are seconds from shift start. The `trace` command reads the SQLite database without changing records. [Trace implementation](../pilot/pilot.py) · [Saved prototype failure](../evidence/part-1/trace-proto-02.txt) · [Saved pilot failure](../evidence/part-1/trace-pilot-0001.txt)

For the live presentation, show `proto-02`, `pilot-0001` and `pilot-0600`. Keep `proto-01` ready if asked to demonstrate a pass. Put the schema diagram on slide 3 and show the three trace outputs on slide 4 or in the terminal. Save a transcript or screenshot with your slides as demo evidence.

**Handoff to Mohamed:** “This part was rejected after inspection, and this one was still waiting at machining. Now we’ll look at all 600 releases to see where work was held up across the shift.” [Project storyline](STORYLINE.md)
