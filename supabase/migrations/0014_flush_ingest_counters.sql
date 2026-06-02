-- flush_ingest_counters: update all three counter columns + progress in one round-trip.
-- Replaces the pattern of calling increment_ingest_counter three times per flush.
create or replace function public.flush_ingest_counters(
  p_run_id   uuid,
  p_inserted integer,
  p_updated  integer,
  p_skipped  integer,
  p_progress integer
)
returns void
language sql
security definer
set search_path = public
as $$
  update public.ingest_runs
  set
    games_inserted = games_inserted + p_inserted,
    games_updated  = games_updated  + p_updated,
    games_skipped  = games_skipped  + p_skipped,
    progress       = p_progress
  where id = p_run_id;
$$;

grant execute on function public.flush_ingest_counters(uuid, integer, integer, integer, integer) to service_role;
