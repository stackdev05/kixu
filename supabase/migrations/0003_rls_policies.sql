-- Row Level Security policies.
--
-- All tables are RLS-enabled. Policies explicitly target `anon, authenticated`
-- (never `to public`) so service_role bypasses RLS as expected, and unintended
-- roles cannot inherit access by default.
--
-- admin_users has RLS enabled but no policies — only service_role can read or
-- write it. is_admin() runs as security definer so RLS policies can call it
-- without the calling role needing direct access.

-- ---------------------------------------------------------------------------
-- Enable RLS on every public table.
-- ---------------------------------------------------------------------------
alter table public.profiles         enable row level security;
alter table public.admin_users      enable row level security;
alter table public.categories       enable row level security;
alter table public.tags             enable row level security;
alter table public.games            enable row level security;
alter table public.games_categories enable row level security;
alter table public.games_tags       enable row level security;
alter table public.game_plays       enable row level security;
alter table public.favorites        enable row level security;

-- ---------------------------------------------------------------------------
-- games
-- ---------------------------------------------------------------------------
create policy "anon and authenticated can read published games"
  on public.games
  for select
  to anon, authenticated
  using (status = 'published');

create policy "admins can do anything on games"
  on public.games
  for all
  to authenticated
  using (public.is_admin(auth.uid()))
  with check (public.is_admin(auth.uid()));

-- ---------------------------------------------------------------------------
-- categories
-- ---------------------------------------------------------------------------
create policy "anyone can read categories"
  on public.categories
  for select
  to anon, authenticated
  using (true);

create policy "admins can manage categories"
  on public.categories
  for all
  to authenticated
  using (public.is_admin(auth.uid()))
  with check (public.is_admin(auth.uid()));

-- ---------------------------------------------------------------------------
-- tags
-- ---------------------------------------------------------------------------
create policy "anyone can read tags"
  on public.tags
  for select
  to anon, authenticated
  using (true);

create policy "admins can manage tags"
  on public.tags
  for all
  to authenticated
  using (public.is_admin(auth.uid()))
  with check (public.is_admin(auth.uid()));

-- ---------------------------------------------------------------------------
-- games_categories
-- ---------------------------------------------------------------------------
create policy "anyone can read game-category links for published games"
  on public.games_categories
  for select
  to anon, authenticated
  using (
    exists (
      select 1
        from public.games
       where games.id = games_categories.game_id
         and games.status = 'published'
    )
  );

create policy "admins can manage links"
  on public.games_categories
  for all
  to authenticated
  using (public.is_admin(auth.uid()))
  with check (public.is_admin(auth.uid()));

-- ---------------------------------------------------------------------------
-- games_tags
-- ---------------------------------------------------------------------------
create policy "anyone can read game-tag links for published games"
  on public.games_tags
  for select
  to anon, authenticated
  using (
    exists (
      select 1
        from public.games
       where games.id = games_tags.game_id
         and games.status = 'published'
    )
  );

create policy "admins can manage tag links"
  on public.games_tags
  for all
  to authenticated
  using (public.is_admin(auth.uid()))
  with check (public.is_admin(auth.uid()));

-- ---------------------------------------------------------------------------
-- profiles
-- ---------------------------------------------------------------------------
create policy "users can read any profile"
  on public.profiles
  for select
  to authenticated
  using (true);

create policy "users can insert their own profile"
  on public.profiles
  for insert
  to authenticated
  with check (auth.uid() = id);

create policy "users can update their own profile"
  on public.profiles
  for update
  to authenticated
  using (auth.uid() = id)
  with check (auth.uid() = id);

create policy "admins can manage profiles"
  on public.profiles
  for all
  to authenticated
  using (public.is_admin(auth.uid()))
  with check (public.is_admin(auth.uid()));

-- ---------------------------------------------------------------------------
-- admin_users: intentionally no policies. Only service_role can touch this.
-- ---------------------------------------------------------------------------

-- ---------------------------------------------------------------------------
-- game_plays
-- ---------------------------------------------------------------------------
create policy "anyone can insert play events"
  on public.game_plays
  for insert
  to anon, authenticated
  with check (true);

create policy "users can read their own plays"
  on public.game_plays
  for select
  to authenticated
  using (auth.uid() = user_id);

create policy "admins can read all plays"
  on public.game_plays
  for select
  to authenticated
  using (public.is_admin(auth.uid()));

-- ---------------------------------------------------------------------------
-- favorites
-- ---------------------------------------------------------------------------
create policy "users can manage their own favorites"
  on public.favorites
  for all
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "admins can read all favorites"
  on public.favorites
  for select
  to authenticated
  using (public.is_admin(auth.uid()));
