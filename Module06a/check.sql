-- Run against the completed pitch export. See verify.py for expected rows.
SELECT COUNT(DISTINCT shift_id) AS shifts, MIN(waiting), MAX(waiting)
FROM history WHERE station='machining';
