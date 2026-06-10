-- Admin-managed landing page layout. Each row is one mosaic tile; automatic
-- tiles are resolved to live content at read time, pinned tiles reference a row.
CREATE TABLE public.landing_layout_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  position integer NOT NULL,
  size text NOT NULL CHECK (size IN ('sm', 'md', 'lg')),
  content_type text NOT NULL CHECK (content_type IN ('game', 'category')),
  content_mode text NOT NULL DEFAULT 'automatic' CHECK (content_mode IN ('pinned', 'automatic')),
  fill_strategy text NOT NULL DEFAULT 'popular' CHECK (fill_strategy IN ('popular', 'newest')),
  game_id uuid REFERENCES public.games(id) ON DELETE SET NULL,
  category_id uuid REFERENCES public.categories(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CHECK (
    content_mode = 'automatic' OR
    (content_mode = 'pinned' AND content_type = 'game' AND game_id IS NOT NULL AND category_id IS NULL) OR
    (content_mode = 'pinned' AND content_type = 'category' AND category_id IS NOT NULL AND game_id IS NULL)
  ),
  CHECK (content_type = 'game' OR size IN ('sm', 'md'))
);

CREATE INDEX landing_layout_items_position_idx ON public.landing_layout_items(position);

CREATE TRIGGER landing_layout_items_set_updated_at
  BEFORE UPDATE ON public.landing_layout_items
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

ALTER TABLE public.landing_layout_items ENABLE ROW LEVEL SECURITY;

CREATE POLICY landing_layout_items_public_read ON public.landing_layout_items
  FOR SELECT TO anon, authenticated USING (true);

INSERT INTO public.landing_layout_items (position, size, content_type, content_mode, fill_strategy)
SELECT generate_series(0, 99), 'sm', 'game', 'automatic', 'popular';
