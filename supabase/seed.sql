-- Local development seed data. Idempotent — safe to re-run.
--
-- Inserts:
--   * 4 categories: Action, Puzzle, Arcade, Strategy
--   * 6 tags: 2-player, multiplayer, mobile, io, casual, retro
--   * 6 sample games (status='published', provider='manual') with
--     category/tag links, mobile_platforms, and optional developer/instructions.
--
-- Does NOT seed profiles or admin_users — those tie to real auth.users rows.
-- To bootstrap an admin, sign up via Supabase Auth and then run:
--   insert into admin_users (id) values ('<your-auth-user-uuid>');

-- ---------------------------------------------------------------------------
-- Categories
-- ---------------------------------------------------------------------------
insert into public.categories (slug, name) values
  ('action',   'Action'),
  ('puzzle',   'Puzzle'),
  ('arcade',   'Arcade'),
  ('strategy', 'Strategy')
on conflict (slug) do nothing;

-- ---------------------------------------------------------------------------
-- Tags
-- ---------------------------------------------------------------------------
insert into public.tags (slug, name) values
  ('2-player',    '2 Player'),
  ('multiplayer', 'Multiplayer'),
  ('mobile',      'Mobile'),
  ('io',          'IO'),
  ('casual',      'Casual'),
  ('retro',       'Retro')
on conflict (slug) do nothing;

-- ---------------------------------------------------------------------------
-- Games
-- ---------------------------------------------------------------------------
insert into public.games (
  slug, title, description, instructions, developer,
  embed_url, width, height, orientation,
  mobile_platforms, desktop_compatible,
  provider, provider_game_id, status
) values
  ('neon-runner',
   'Neon Runner',
   'Endless cyberpunk runner with neon visuals.',
   'Tap or press Space to jump. Double-tap for double jump. Avoid obstacles to survive.',
   'NeonStudios',
   'https://example.com/games/neon-runner', 800, 600, 'landscape',
   '{ios,android}', true, 'manual', 'neon-runner', 'published'),

  ('block-puzzle',
   'Block Puzzle',
   'Classic block-matching puzzle game.',
   'Drag blocks onto the grid. Clear full rows or columns to score.',
   'PuzzleSoft',
   'https://example.com/games/block-puzzle', 800, 600, 'landscape',
   '{ios,android}', true, 'manual', 'block-puzzle', 'published'),

  ('retro-invaders',
   'Retro Invaders',
   'Pixel-art arcade shooter homage.',
   null,
   null,
   'https://example.com/games/retro-invaders', 800, 600, 'landscape',
   '{ios,android}', true, 'manual', 'retro-invaders', 'published'),

  ('castle-defense',
   'Castle Defense',
   'Tower-defense strategy across medieval maps.',
   null,
   'FortressGames',
   'https://example.com/games/castle-defense', 800, 600, 'landscape',
   '{ios,android}', true, 'manual', 'castle-defense', 'published'),

  ('snake-arena-io',
   'Snake Arena IO',
   'Massively multiplayer snake-style IO game.',
   null,
   null,
   'https://example.com/games/snake-arena-io', 800, 600, 'landscape',
   '{ios,android}', true, 'manual', 'snake-arena-io', 'published'),

  ('pocket-solitaire',
   'Pocket Solitaire',
   'Mobile-first solitaire with daily challenges.',
   'Move cards to the foundation piles in ascending suit order. Tap a card to auto-move it.',
   'CardCraft',
   'https://example.com/games/pocket-solitaire', 800, 600, 'landscape',
   '{ios,android}', true, 'manual', 'pocket-solitaire', 'published')
on conflict (slug) do nothing;

-- ---------------------------------------------------------------------------
-- Game <-> Category links
-- ---------------------------------------------------------------------------
insert into public.games_categories (game_id, category_id)
select g.id, c.id
  from (values
    ('neon-runner',      'action'),
    ('neon-runner',      'arcade'),
    ('block-puzzle',     'puzzle'),
    ('retro-invaders',   'action'),
    ('retro-invaders',   'arcade'),
    ('castle-defense',   'strategy'),
    ('snake-arena-io',   'arcade'),
    ('snake-arena-io',   'action'),
    ('pocket-solitaire', 'puzzle')
  ) as pair(game_slug, category_slug)
  join public.games g      on g.slug = pair.game_slug
  join public.categories c on c.slug = pair.category_slug
on conflict do nothing;

-- ---------------------------------------------------------------------------
-- Game <-> Tag links
-- ---------------------------------------------------------------------------
insert into public.games_tags (game_id, tag_id)
select g.id, t.id
  from (values
    ('neon-runner',      'retro'),
    ('neon-runner',      'casual'),
    ('block-puzzle',     'mobile'),
    ('block-puzzle',     'casual'),
    ('retro-invaders',   'retro'),
    ('castle-defense',   'multiplayer'),
    ('snake-arena-io',   'io'),
    ('snake-arena-io',   'multiplayer'),
    ('pocket-solitaire', 'mobile'),
    ('pocket-solitaire', 'casual')
  ) as pair(game_slug, tag_slug)
  join public.games g on g.slug = pair.game_slug
  join public.tags  t on t.slug = pair.tag_slug
on conflict do nothing;
