-- Add to a disposable database after dispatch.sql. Log every accepted transition.
CREATE TABLE improvement (
    id INTEGER PRIMARY KEY,
    task TEXT NOT NULL CHECK(length(trim(task))>0),
    owner TEXT NOT NULL CHECK(length(trim(owner))>0),
    state TEXT NOT NULL DEFAULT 'proposed' CHECK(state IN ('proposed','testing','closed'))
) STRICT;
CREATE TABLE action_history (
    seq INTEGER PRIMARY KEY,
    action_id INTEGER NOT NULL REFERENCES improvement(id),
    old_state TEXT,
    new_state TEXT NOT NULL,
    owner TEXT NOT NULL,
    changed_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
) STRICT;
CREATE TRIGGER start_proposal BEFORE INSERT ON improvement WHEN NEW.state <> 'proposed'
BEGIN SELECT RAISE(ABORT,'Start with a proposal'); END;
CREATE TRIGGER opened AFTER INSERT ON improvement BEGIN
    INSERT INTO action_history(action_id,new_state,owner) VALUES(NEW.id,NEW.state,NEW.owner);
END;
CREATE TRIGGER validate_change BEFORE UPDATE OF state ON improvement
WHEN OLD.state <> NEW.state AND NOT (
    (OLD.state='proposed' AND NEW.state='testing') OR
    (OLD.state='testing' AND NEW.state IN ('closed','proposed')))
BEGIN SELECT RAISE(ABORT,'Invalid action transition'); END;
CREATE TRIGGER changed AFTER UPDATE OF state ON improvement WHEN OLD.state <> NEW.state BEGIN
    INSERT INTO action_history(action_id,old_state,new_state,owner)
    VALUES(NEW.id,OLD.state,NEW.state,NEW.owner);
END;

-- Re-evaluate the entire manifest at the point of sign-off, even after an incident edit.
CREATE TABLE signoff (id INTEGER PRIMARY KEY, approved_by TEXT NOT NULL CHECK(length(trim(approved_by))>0)) STRICT;
CREATE TRIGGER final_check BEFORE INSERT ON signoff
WHEN (SELECT COUNT(*) FROM manifest)<>250 OR EXISTS (
    SELECT 1 FROM manifest LEFT JOIN release_check USING(specimen_id)
    WHERE status IS NOT 'eligible'
)
BEGIN SELECT RAISE(ABORT,'Review pickup before release'); END;
