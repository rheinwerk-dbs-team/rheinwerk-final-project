-- Each operation is one visit. A queued part accrues wait through shift end.
WITH stations(seq, station) AS (
    VALUES (1,'preparation'), (2,'machining'), (3,'assembly'),
           (4,'inspection'), (5,'packing')
), visits AS (
    SELECT o.station, COUNT(o.finished_s) AS finished,
           SUM(o.started_s IS NULL) AS waiting,
           SUM(o.started_s IS NOT NULL AND o.finished_s IS NULL) AS active,
           AVG(COALESCE(o.started_s, s.duration_s) - o.arrived_s) AS wait_s
    FROM part p JOIN shift s USING (shift_id)
    JOIN operation o USING (part_id)
    WHERE p.shift_id = :shift
    GROUP BY o.station
), stops AS (
    -- Aggregate separately so each stop counts once regardless of queue size.
    SELECT station, SUM(ends_s - starts_s) AS downtime_s
    FROM downtime WHERE shift_id = :shift GROUP BY station
)
SELECT st.station, COALESCE(finished, 0) AS finished,
       COALESCE(waiting, 0) AS waiting, COALESCE(active, 0) AS active,
       ROUND(COALESCE(wait_s, 0) / 60.0, 2) AS avg_wait_min,
       COALESCE(downtime_s, 0) / 60.0 AS downtime_min
FROM stations st LEFT JOIN visits USING (station) LEFT JOIN stops USING (station)
WHERE EXISTS (SELECT 1 FROM shift WHERE shift_id = :shift)
ORDER BY st.seq;
