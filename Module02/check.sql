-- Run against the completed pitch export. See verify.py for expected rows.
SELECT original_quality, packed, COUNT(*) AS exposed
FROM release_check WHERE exposed=1
GROUP BY original_quality, packed ORDER BY original_quality, packed;
