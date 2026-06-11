CREATE EXTENSION IF NOT EXISTS pg_trgm;

CREATE INDEX IF NOT EXISTS games_title_trgm_idx
  ON games USING gin (lower(title) gin_trgm_ops)
  WHERE status = 'published';

-- Fuzzy title search ranked by trigram similarity, optionally scoped to a primary
-- category. SECURITY DEFINER so the anon role can call it (only published games).
CREATE OR REPLACE FUNCTION public.search_games_trigram(
  p_query text,
  p_category_id uuid DEFAULT NULL,
  p_limit integer DEFAULT 20
)
RETURNS TABLE (id uuid, score real)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT g.id, similarity(lower(g.title), lower(p_query)) AS score
  FROM games g
  WHERE g.status = 'published'
    AND lower(g.title) % lower(p_query)
    AND (p_category_id IS NULL OR g.category_id = p_category_id)
  ORDER BY score DESC, g.play_count DESC
  LIMIT p_limit;
$$;
