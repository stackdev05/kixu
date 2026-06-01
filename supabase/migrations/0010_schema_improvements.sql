-- ---------------------------------------------------------------------------
-- 0010_schema_improvements.sql
-- ---------------------------------------------------------------------------

-- Missing indexes for RPC performance and sort queries
-- games_tags and games_categories non-leading FK columns are unindexed;
-- the count_games_by_tag_ids / count_games_by_category_ids RPCs need them.
CREATE INDEX games_tags_tag_id_idx              ON public.games_tags(tag_id);
CREATE INDEX games_categories_category_id_idx  ON public.games_categories(category_id);

-- Default games list sort and popularity sort.
CREATE INDEX games_updated_at_idx   ON public.games(updated_at DESC);
CREATE INDEX games_play_count_idx   ON public.games(play_count DESC) WHERE status = 'published';

-- Favorites: game_id FK had no index.
CREATE INDEX favorites_game_id_idx ON public.favorites(game_id);

-- ---------------------------------------------------------------------------
-- updated_at for categories and tags
-- ---------------------------------------------------------------------------
ALTER TABLE public.categories ADD COLUMN updated_at timestamptz NOT NULL DEFAULT now();
ALTER TABLE public.tags       ADD COLUMN updated_at timestamptz NOT NULL DEFAULT now();

CREATE TRIGGER categories_set_updated_at
  BEFORE UPDATE ON public.categories
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TRIGGER tags_set_updated_at
  BEFORE UPDATE ON public.tags
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ---------------------------------------------------------------------------
-- Fix games_categories category FK: CASCADE → RESTRICT
-- The application enforces CATEGORY_IN_USE (409) before allowing deletion.
-- RESTRICT ensures the DB also enforces this, activating the 23503 catch
-- in CategoriesService.remove() as a TOCTOU race guard.
-- ---------------------------------------------------------------------------
ALTER TABLE public.games_categories
  DROP CONSTRAINT games_categories_category_id_fkey,
  ADD  CONSTRAINT games_categories_category_id_fkey
    FOREIGN KEY (category_id)
    REFERENCES public.categories(id)
    ON DELETE RESTRICT;
