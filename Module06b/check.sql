-- Run against the completed pitch export. See verify.py for expected rows.
SELECT seconds, MAX(CASE WHEN seed=42 THEN packed END) AS example,
       SUM(packed>=350) AS successes, COUNT(*) AS trials
FROM moves GROUP BY seconds ORDER BY seconds;
