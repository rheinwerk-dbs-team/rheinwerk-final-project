-- Run from the repository root with the SQLite CLI and the seed 42 demo database.
.headers on
.mode csv

-- Keep the inspection verdict and acceptance by the shift cutoff as two fields.
.once my-pilot-module-2/specimen_results.csv
SELECT so.specimen_id, so.phase, so.part_id, so.revision_id, so.outcome AS quality_outcome,
       CASE
           WHEN so.phase = 'prototype' THEN NULL
           WHEN so.outcome = 'fail' THEN 'rejected'
           WHEN so.outcome = 'pass' AND pack.finished_s <= sh.duration_s THEN 'accepted'
           ELSE 'unfinished'
       END AS production_status
FROM specimen_outcome AS so
LEFT JOIN part AS p USING (part_id)
LEFT JOIN shift AS sh ON sh.shift_id = p.shift_id
LEFT JOIN operation AS pack ON pack.part_id = p.part_id AND pack.station = 'packing'
ORDER BY so.phase DESC, so.specimen_id;

-- Preserve required tests with no reading so pending results remain visible.
.once my-pilot-module-2/test_results.csv
SELECT specimen_id, phase, part_id, revision_id, test_code, unit,
       lower_limit, upper_limit, value AS reading, measured_s, outcome
FROM test_outcome
ORDER BY phase DESC, specimen_id, test_code;

-- Keep one row per station visit and label it with the linked specimen ID.
.once my-pilot-module-2/station_history.csv
SELECT s.specimen_id, o.part_id, p.shift_id, o.station, o.arrived_s, o.started_s, o.finished_s,
       CASE
           WHEN o.finished_s IS NOT NULL THEN 'finished'
           WHEN o.started_s IS NOT NULL THEN 'in_process'
           ELSE 'waiting'
       END AS station_status
FROM operation AS o
JOIN part AS p USING (part_id)
JOIN specimen AS s USING (part_id)
ORDER BY o.part_id, o.arrived_s;
