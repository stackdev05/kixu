-- Drop the trigger column — manual-only ingestion going forward.
ALTER TABLE ingest_runs DROP COLUMN trigger;
