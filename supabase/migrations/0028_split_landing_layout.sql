-- Split the combined landing layout into separate game and category tables.
-- Each table is implicitly one content type (no content_type column).

CREATE TABLE public.landing_game_layout_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  position integer NOT NULL,
  size text NOT NULL CHECK (size IN ('sm', 'md', 'lg')),
  content_mode text NOT NULL DEFAULT 'automatic' CHECK (content_mode IN ('pinned', 'automatic')),
  fill_strategy text NOT NULL DEFAULT 'popular' CHECK (fill_strategy IN ('popular', 'newest')),
  game_id uuid REFERENCES public.games(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CHECK (content_mode = 'automatic' OR (content_mode = 'pinned' AND game_id IS NOT NULL))
);

CREATE INDEX landing_game_layout_items_position_idx ON public.landing_game_layout_items(position);

CREATE TRIGGER landing_game_layout_items_set_updated_at
  BEFORE UPDATE ON public.landing_game_layout_items
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

ALTER TABLE public.landing_game_layout_items ENABLE ROW LEVEL SECURITY;

CREATE POLICY landing_game_layout_items_public_read ON public.landing_game_layout_items
  FOR SELECT TO anon, authenticated USING (true);

CREATE TABLE public.landing_category_layout_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  position integer NOT NULL,
  size text NOT NULL CHECK (size IN ('sm', 'md')),
  content_mode text NOT NULL DEFAULT 'automatic' CHECK (content_mode IN ('pinned', 'automatic')),
  fill_strategy text NOT NULL DEFAULT 'popular' CHECK (fill_strategy IN ('popular', 'newest')),
  category_id uuid REFERENCES public.categories(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CHECK (content_mode = 'automatic' OR (content_mode = 'pinned' AND category_id IS NOT NULL))
);

CREATE INDEX landing_category_layout_items_position_idx ON public.landing_category_layout_items(position);

CREATE TRIGGER landing_category_layout_items_set_updated_at
  BEFORE UPDATE ON public.landing_category_layout_items
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

ALTER TABLE public.landing_category_layout_items ENABLE ROW LEVEL SECURITY;

CREATE POLICY landing_category_layout_items_public_read ON public.landing_category_layout_items
  FOR SELECT TO anon, authenticated USING (true);

-- Seed games: 100 automatic-popular tiles.
INSERT INTO public.landing_game_layout_items (position, size, content_mode, fill_strategy)
SELECT generate_series(0, 99), 'sm', 'automatic', 'popular';

-- Seed categories: one pinned tile per category, ordered by published primary game count.
WITH ranked_categories AS (
  SELECT
    c.id,
    row_number() OVER (
      ORDER BY (
        SELECT count(*)
        FROM public.games_categories gc
        JOIN public.games g ON g.id = gc.game_id
        WHERE gc.category_id = c.id AND gc.is_primary = true AND g.status = 'published'
      ) DESC,
      c.name ASC
    ) - 1 AS position
  FROM public.categories c
)
INSERT INTO public.landing_category_layout_items (position, size, content_mode, fill_strategy, category_id)
SELECT position, 'sm', 'pinned', 'popular', id
FROM ranked_categories;

DROP TABLE IF EXISTS public.landing_layout_items;
