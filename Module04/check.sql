-- Run against the completed pitch export. See verify.py for expected rows.
SELECT COUNT(*) AS listed, COUNT(DISTINCT specimen_id) AS unique_ids,
       SUM(status IS NOT 'eligible') AS unsafe
FROM manifest LEFT JOIN release_check USING(specimen_id);
