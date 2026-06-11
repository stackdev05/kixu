CREATE TABLE ingest_runs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  provider text NOT NULL CHECK (provider IN ('gamepix','gamedistribution','gamemonetize')),
  status text NOT NULL DEFAULT 'running' CHECK (status IN ('running','success','partial','failed')),
  trigger text NOT NULL CHECK (trigger IN ('manual','cron')),
  triggered_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  started_at timestamptz NOT NULL DEFAULT now(),
  finished_at timestamptz,
  games_inserted integer NOT NULL DEFAULT 0,
  games_updated integer NOT NULL DEFAULT 0,
  games_skipped integer NOT NULL DEFAULT 0,
  error_message text
);

CREATE INDEX ingest_runs_provider_status_idx ON ingest_runs(provider, status);
CREATE INDEX ingest_runs_started_at_idx ON ingest_runs(started_at DESC);

ALTER TABLE ingest_runs ENABLE ROW LEVEL SECURITY;
