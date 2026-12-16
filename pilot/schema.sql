-- Store each shift's time limit and production target once.
CREATE TABLE IF NOT EXISTS shift (
    shift_id TEXT PRIMARY KEY NOT NULL,
    duration_s INTEGER NOT NULL CHECK (duration_s > 0),
    target INTEGER NOT NULL CHECK (target > 0),
    seed INTEGER NOT NULL,
    source TEXT NOT NULL CHECK (source = 'synthetic')
) STRICT;

-- One row per released housing. The foreign key links it to its shift.
CREATE TABLE IF NOT EXISTS part (
    part_id INTEGER PRIMARY KEY,
    shift_id TEXT NOT NULL REFERENCES shift(shift_id),
    released_s INTEGER NOT NULL CHECK (released_s >= 0)
) STRICT;

-- One row per housing and station. NULL start and finish times preserve the
-- difference between waiting, in progress, and completed work.
CREATE TABLE IF NOT EXISTS operation (
    part_id INTEGER NOT NULL REFERENCES part(part_id),
    station TEXT NOT NULL CHECK (station IN
        ('preparation', 'machining', 'assembly', 'inspection', 'packing')),
    arrived_s INTEGER NOT NULL CHECK (arrived_s >= 0),
    started_s INTEGER CHECK (started_s >= arrived_s),
    finished_s INTEGER CHECK (finished_s IS NULL OR (started_s IS NOT NULL AND finished_s > started_s)),
    PRIMARY KEY (part_id, station)
) STRICT;

-- Record each machining stop once, even when it delays several parts.
CREATE TABLE IF NOT EXISTS downtime (
    stop_id INTEGER PRIMARY KEY,
    shift_id TEXT NOT NULL REFERENCES shift(shift_id),
    station TEXT NOT NULL CHECK (station = 'machining'),
    starts_s INTEGER NOT NULL CHECK (starts_s >= 0),
    ends_s INTEGER NOT NULL CHECK (ends_s > starts_s),
    reason TEXT NOT NULL
) STRICT;

-- The original width-only pilot used this table. New pilots use the revision
-- and measurement tables in quality.sql.
CREATE TABLE IF NOT EXISTS inspection (
    part_id INTEGER PRIMARY KEY REFERENCES part(part_id),
    measured_s INTEGER NOT NULL CHECK (measured_s >= 0),
    width_um INTEGER NOT NULL CHECK (width_um > 0),
    result TEXT GENERATED ALWAYS AS (
        CASE WHEN width_um BETWEEN 49900 AND 50100 THEN 'pass' ELSE 'fail' END
    ) STORED
) STRICT;
