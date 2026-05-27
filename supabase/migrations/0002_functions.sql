-- Helper functions and trigger functions for Kixu.

-- ---------------------------------------------------------------------------
-- is_admin(uid uuid) -> boolean
--
-- Returns true if uid is present in admin_users. Used by RLS policies, so it
-- runs as security definer with a fixed search_path to avoid hijacking via
-- search_path manipulation. NULL uid (e.g. anonymous calls) returns false.
-- ---------------------------------------------------------------------------
create or replace function public.is_admin(uid uuid)
returns boolean
language sql
security definer
stable
set search_path = public
as $$
  select case
    when uid is null then false
    else exists (select 1 from public.admin_users where id = uid)
  end;
$$;

revoke all on function public.is_admin(uuid) from public;
grant execute on function public.is_admin(uuid) to anon, authenticated, service_role;

-- ---------------------------------------------------------------------------
-- increment_play_count() trigger
--
-- After insert on game_plays, bumps games.play_count for the played game.
-- ---------------------------------------------------------------------------
create or replace function public.increment_play_count()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  update public.games
     set play_count = play_count + 1
   where id = new.game_id;
  return new;
end;
$$;

-- ---------------------------------------------------------------------------
-- set_updated_at() trigger
--
-- Generic BEFORE UPDATE trigger that stamps NEW.updated_at = now().
-- ---------------------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;
