-- New in this branch.
ALTER TABLE app.thing ADD COLUMN archived_at timestamptz;
ALTER TABLE app.project DROP COLUMN legacy_code;
