-- The generator leaves started_s or finished_s NULL for events beyond cutoff.
-- Keep stations with no arrivals. Join only to the shift and its parts so that
-- a second quality reading can never count a station visit twice.
WITH stations(station) AS (
    VALUES ('preparation'), ('machining'), ('assembly'), ('inspection'), ('packing')
),
visits AS (
    SELECT p.shift_id, o.station, COUNT(o.finished_s) AS finished,
           SUM(o.started_s IS NULL) AS waiting,
           SUM(o.started_s IS NOT NULL AND o.finished_s IS NULL) AS active,
           SUM(COALESCE(o.started_s, s.duration_s) - o.arrived_s) AS wait_s,
           COUNT(*) AS arrivals
    FROM pilot.part AS p
    JOIN pilot.operation AS o USING (part_id)
    JOIN pilot.shift AS s USING (shift_id)
    WHERE p.shift_id = :shift
    GROUP BY p.shift_id, o.station
),
-- One stop affects many parts. Sum each event once, independently of visits.
stops AS (
    SELECT shift_id, station, SUM(ends_s - starts_s) AS downtime_s
    FROM pilot.downtime
    WHERE shift_id = :shift
    GROUP BY shift_id, station
)
SELECT s.shift_id, st.station, COALESCE(v.finished, 0) AS finished,
       COALESCE(v.waiting, 0) AS waiting, COALESCE(v.active, 0) AS active,
       COALESCE(v.wait_s, 0) AS wait_s, COALESCE(v.arrivals, 0) AS arrivals,
       COALESCE(d.downtime_s, 0) AS downtime_s
FROM pilot.shift AS s CROSS JOIN stations AS st
LEFT JOIN visits AS v ON v.shift_id = s.shift_id AND v.station = st.station
LEFT JOIN stops AS d ON d.shift_id = s.shift_id AND d.station = st.station
WHERE s.shift_id = :shift
ORDER BY st.station;
