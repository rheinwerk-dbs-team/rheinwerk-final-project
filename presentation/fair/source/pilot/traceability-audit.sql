-- Check that the stored references point to real rows and each part has a specimen.
SELECT (SELECT COUNT(*) FROM pragma_foreign_key_check) AS foreign_key_violations,
       (
           SELECT COUNT(*)
           FROM part AS p
           LEFT JOIN specimen AS s USING (part_id)
           WHERE s.specimen_id IS NULL
       ) AS pilot_parts_without_specimen;

-- Compare the number of parts with the number of station visits they produced.
SELECT COUNT(DISTINCT part_id) AS parts_with_operations,
       COUNT(*) AS station_operations
FROM operation;

-- Count readings separately from specimens, because a specimen may have two readings.
WITH readings_by_phase AS (
    SELECT s.phase, COUNT(*) AS measurements
    FROM test_measurement AS m
    JOIN specimen AS s USING (specimen_id)
    GROUP BY s.phase
)
SELECT s.phase,
       COUNT(*) AS specimens,
       COALESCE(r.measurements, 0) AS measurements,
       SUM(s.outcome = 'pass') AS passed,
       SUM(s.outcome = 'fail') AS failed,
       SUM(s.outcome = 'pending') AS pending
FROM specimen_outcome AS s
LEFT JOIN readings_by_phase AS r USING (phase)
GROUP BY s.phase, r.measurements
ORDER BY s.phase;

-- Show the same limit and reading data used by the trace command.
SELECT specimen_id, revision_id, test_code,
       lower_limit, upper_limit,
       COALESCE(CAST(value AS TEXT), 'awaiting reading') AS reading,
       unit, outcome
FROM test_outcome
WHERE specimen_id IN ('proto-02', 'pilot-0001', 'pilot-0600')
ORDER BY specimen_id, test_code;
