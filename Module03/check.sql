-- Run against the completed pitch export. See verify.py for expected rows.
SELECT priority, specimen_id, original_fit, margin_um, measured_s
FROM recheck_priority ORDER BY priority LIMIT 3;
