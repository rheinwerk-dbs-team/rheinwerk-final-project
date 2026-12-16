-- Teaching scenario for one shift and a single fit gauge.
-- Times are seconds into the shift. The last good check is exclusive.
CREATE TABLE incident (
    shift_id TEXT PRIMARY KEY REFERENCES shift,
    last_good_s INTEGER NOT NULL,
    alert_s INTEGER NOT NULL CHECK(alert_s > last_good_s),
    reason TEXT NOT NULL
) STRICT;

-- Keep the original reading. A second gauge supplies a separate result.
CREATE TABLE recheck (
    specimen_id TEXT PRIMARY KEY REFERENCES specimen,
    gauge TEXT NOT NULL CHECK(gauge='QC-02'),
    fit_um INTEGER NOT NULL,
    reviewer TEXT NOT NULL CHECK(length(trim(reviewer)) > 0),
    decision TEXT NOT NULL CHECK(decision IN ('hold','approve'))
) STRICT;

CREATE VIEW release_check AS
WITH scope AS (
    SELECT s.specimen_id, s.part_id, s.outcome AS original_quality, s.phase,
           fit.measured_s, fit.value AS original_fit, fit.lower_limit, fit.upper_limit,
           COALESCE(pack.finished_s <= sh.duration_s,0) AS packed,
           COALESCE(fit.measured_s > i.last_good_s AND fit.measured_s <= i.alert_s,0) AS exposed,
           r.fit_um AS new_fit, r.decision
    FROM specimen_outcome s
    LEFT JOIN test_outcome fit ON fit.specimen_id=s.specimen_id AND fit.test_code='fit'
    LEFT JOIN part p ON p.part_id=s.part_id
    LEFT JOIN shift sh ON sh.shift_id=p.shift_id
    LEFT JOIN operation pack ON pack.part_id=p.part_id AND pack.station='packing'
    LEFT JOIN incident i ON i.shift_id=p.shift_id
    LEFT JOIN recheck r ON r.specimen_id=s.specimen_id
)
SELECT *, CASE
    WHEN phase <> 'pilot' THEN 'prototype'
    WHEN original_quality='fail' THEN 'original reject'
    WHEN original_quality<>'pass' OR packed=0 OR original_fit IS NULL THEN 'unfinished'
    WHEN exposed=0 THEN 'eligible'
    WHEN new_fit IS NULL THEN 'hold'
    WHEN new_fit NOT BETWEEN lower_limit AND upper_limit THEN 'failed recheck'
    WHEN decision='approve' THEN 'eligible'
    ELSE 'hold' END AS status
FROM scope;

-- Only the 44 packed parts under investigation are candidates for this demo.
CREATE TRIGGER check_scope BEFORE INSERT ON recheck
WHEN NOT EXISTS (SELECT 1 FROM release_check
                 WHERE specimen_id=NEW.specimen_id AND status='hold' AND exposed=1)
BEGIN
    SELECT RAISE(ABORT,'This part is outside the packed hold list');
END;

CREATE TABLE manifest (specimen_id TEXT PRIMARY KEY REFERENCES specimen) STRICT;
CREATE TRIGGER release_gate BEFORE INSERT ON manifest
WHEN NOT EXISTS (SELECT 1 FROM release_check
                 WHERE specimen_id=NEW.specimen_id AND status='eligible')
BEGIN
    SELECT RAISE(ABORT,'Quality gate blocked this housing');
END;
CREATE TRIGGER locked_id BEFORE UPDATE ON manifest
BEGIN
    SELECT RAISE(ABORT,'Remove the old entry and scan the new part');
END;

-- Rank the original exposure cohort. Keep that rank stable as rechecks arrive.
-- A smaller margin signals sensitivity to a change, not a probability of failure.
CREATE VIEW recheck_priority AS
WITH margins AS (
    SELECT *, MIN(original_fit - lower_limit, upper_limit - original_fit) AS margin_um,
           CASE WHEN original_fit - lower_limit <= upper_limit - original_fit
                THEN lower_limit ELSE upper_limit END AS nearest_limit
    FROM release_check
    WHERE exposed = 1 AND packed = 1 AND phase = 'pilot' AND original_quality = 'pass'
)
SELECT ROW_NUMBER() OVER (ORDER BY margin_um, measured_s, specimen_id) AS priority, *
FROM margins;


-- Use the same ranking for the displayed queue and for writes.
-- The original cohort stays fixed while pending IDs advance in priority order.
CREATE TRIGGER require_next_recheck
BEFORE INSERT ON recheck
WHEN NEW.specimen_id IS NOT (
    SELECT specimen_id FROM recheck_priority
    WHERE status='hold' ORDER BY priority LIMIT 1
)
BEGIN
    SELECT RAISE(ABORT, 'Recheck the highest-priority held housing first');
END;
