-- Run against the completed pitch export. See verify.py for expected rows.
SELECT station, arrivals, finished, waiting, active,
       ROUND(wait_s / 60.0 / NULLIF(arrivals,0),2) AS mean_wait_min
FROM station_report ORDER BY station;
