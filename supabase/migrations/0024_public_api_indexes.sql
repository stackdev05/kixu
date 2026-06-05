-- Indexes supporting the public (player portal) read API.
--
-- All public reads go through the anon role, whose RLS policy restricts games to
-- status = 'published'; the partial indexes below match that predicate so the
-- planner can use them for the default list/sort/search paths.
--
-- Category filtering uses games.category_id (the denormalized pointer to each
-- game's primary category kept in sync by the classification system) rather than
-- the games_categories join: the restored join table has no anon read policy, and
-- category_id already identifies the primary category.

-- Default list sort: most-played published games.
CREATE INDEX games_published_play_count_idx
  ON public.games(play_count DESC) WHERE status = 'published';

-- Alternate list sort: newest published games.
CREATE INDEX games_published_created_at_idx
  ON public.games(created_at DESC) WHERE status = 'published';

-- Category page: published games whose primary category matches.
CREATE INDEX games_published_category_idx
  ON public.games(category_id) WHERE status = 'published';

-- Simple title search (ILIKE on lower(title)) over published games.
CREATE INDEX games_published_title_lower_idx
  ON public.games(lower(title)) WHERE status = 'published';
