-- Run against the completed pitch export. See verify.py for expected rows.
SELECT COUNT(*) AS released, SUM(packed) AS packed,
       SUM(original_quality='fail') AS rejected,
       SUM(packed=0 AND original_quality IS NOT 'fail') AS unfinished
FROM release_check WHERE phase='pilot';
