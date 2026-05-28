-- Initial schema for Kixu.
--
-- Tables: profiles, admin_users, categories, tags, games,
--         games_categories, games_tags, game_plays, favorites.
--
-- Conventions:
--   * UUID primary keys default to gen_random_uuid() (pgcrypto ships with Supabase Postgres).
--   * created_at/updated_at are timestamptz not null default now().
--   * Cross-references to auth.users use on delete cascade or set null per row semantics.

-- ---------------------------------------------------------------------------
-- profiles: 1:1 with auth.users, exposes display info to other users.
-- ---------------------------------------------------------------------------
create table public.profiles (
  id           uuid primary key references auth.users(id) on delete cascade,
  display_name text not null,
  avatar_url   text,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- admin_users: presence in this table grants admin privileges via is_admin().
-- Service role bypasses RLS; no anon/authenticated policies exist by design.
-- ---------------------------------------------------------------------------
create table public.admin_users (
  id         uuid primary key references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- categories / tags: lightweight taxonomies for games.
-- ---------------------------------------------------------------------------
create table public.categories (
  id         uuid primary key default gen_random_uuid(),
  slug       text unique not null,
  name       text not null,
  created_at timestamptz not null default now()
);

create table public.tags (
  id         uuid primary key default gen_random_uuid(),
  slug       text unique not null,
  name       text not null,
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- games: catalog entries from providers (gamepix, gamedistribution, ...)
-- or manually curated.
-- ---------------------------------------------------------------------------
create table public.games (
  id   uuid primary key default gen_random_uuid(),
  slug text unique not null,

  -- Display
  title         text not null,
  description   text,
  thumbnail_url text,
  banner_url    text,
  icon_url      text,

  -- Embed
  embed_url          text not null,
  embed_type         text not null default 'iframe' check (embed_type in ('iframe','redirect')),
  width              integer,
  height             integer,
  orientation        text check (orientation in ('landscape','portrait','both')),
  mobile_compatible  boolean not null default true,
  desktop_compatible boolean not null default true,

  -- Provider tracking
  provider              text not null check (provider in ('gamepix','gamedistribution','gamemonetize','manual')),
  provider_game_id      text,
  provider_namespace    text,
  source_url            text,
  provider_payload      jsonb,
  provider_published_at timestamptz,
  provider_updated_at   timestamptz,

  -- Discovery / ranking
  quality_score numeric(4,3),
  play_count    integer not null default 0,

  -- Review workflow
  status      text not null default 'draft' check (status in ('draft','published','rejected')),
  reviewed_at timestamptz,
  reviewed_by uuid references auth.users(id) on delete set null,

  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),

  unique (provider, provider_game_id)
);

-- ---------------------------------------------------------------------------
-- Join tables: games_categories, games_tags.
-- ---------------------------------------------------------------------------
create table public.games_categories (
  game_id     uuid not null references public.games(id) on delete cascade,
  category_id uuid not null references public.categories(id) on delete cascade,
  created_at  timestamptz not null default now(),
  primary key (game_id, category_id)
);

create table public.games_tags (
  game_id    uuid not null references public.games(id) on delete cascade,
  tag_id     uuid not null references public.tags(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (game_id, tag_id)
);

-- ---------------------------------------------------------------------------
-- game_plays: append-only log of play events. user_id nullable for anon.
-- session_id is a client-generated UUID used to attribute anon activity.
-- ---------------------------------------------------------------------------
create table public.game_plays (
  id               uuid primary key default gen_random_uuid(),
  user_id          uuid references auth.users(id) on delete set null,
  session_id       text not null,
  game_id          uuid not null references public.games(id) on delete cascade,
  started_at       timestamptz not null default now(),
  duration_seconds integer
);

-- ---------------------------------------------------------------------------
-- favorites: per-user game bookmarks.
-- ---------------------------------------------------------------------------
create table public.favorites (
  user_id    uuid not null references auth.users(id) on delete cascade,
  game_id    uuid not null references public.games(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, game_id)
);

-- ---------------------------------------------------------------------------
-- Indexes
-- ---------------------------------------------------------------------------
create index games_status_published_idx on public.games(status) where status = 'published';
create index games_status_draft_idx     on public.games(status) where status = 'draft';
create index games_provider_idx         on public.games(provider);
create index games_quality_score_idx    on public.games(quality_score desc nulls last) where status = 'published';
create index games_slug_idx             on public.games(slug);

create index game_plays_game_id_idx    on public.game_plays(game_id);
create index game_plays_user_id_idx    on public.game_plays(user_id) where user_id is not null;
create index game_plays_session_id_idx on public.game_plays(session_id);

create index favorites_user_id_idx on public.favorites(user_id);
