-- increment_ingest_counter
-- Atomically bumps one counter column on ingest_runs in a single UPDATE.
-- Replaces the read-modify-write (SELECT + UPDATE) pattern in RunRecorderService.
create or replace function public.increment_ingest_counter(
  p_run_id  uuid,
  p_col     text,
  p_amount  integer
)
returns void
language sql
security definer
set search_path = public
as $$
  update public.ingest_runs
  set
    games_inserted = games_inserted + (case when p_col = 'games_inserted' then p_amount else 0 end),
    games_updated  = games_updated  + (case when p_col = 'games_updated'  then p_amount else 0 end),
    games_skipped  = games_skipped  + (case when p_col = 'games_skipped'  then p_amount else 0 end)
  where id = p_run_id;
$$;

-- count_games_by_tag_ids
-- Returns tag_id + game_count in a single grouped query.
-- Replaces N parallel HEAD requests (one per tag on the current page) with
-- one SQL round-trip, regardless of page size.
create or replace function public.count_games_by_tag_ids(p_tag_ids uuid[])
returns table(tag_id uuid, game_count bigint)
language sql
stable
security definer
set search_path = public
as $$
  select tag_id, count(*)::bigint as game_count
  from public.games_tags
  where tag_id = any(p_tag_ids)
  group by tag_id;
$$;

-- count_games_by_category_ids
-- Same pattern for categories.
create or replace function public.count_games_by_category_ids(p_category_ids uuid[])
returns table(category_id uuid, game_count bigint)
language sql
stable
security definer
set search_path = public
as $$
  select category_id, count(*)::bigint as game_count
  from public.games_categories
  where category_id = any(p_category_ids)
  group by category_id;
$$;

grant execute on function public.increment_ingest_counter(uuid, text, integer) to service_role;
grant execute on function public.count_games_by_tag_ids(uuid[])                to service_role;
grant execute on function public.count_games_by_category_ids(uuid[])           to service_role;
