-- RPC functions for sorting categories/tags by linked game count.

CREATE OR REPLACE FUNCTION list_categories_by_games(
  p_ascending boolean,
  p_limit    int,
  p_offset   int,
  p_search   text DEFAULT NULL
) RETURNS TABLE(
  id uuid, slug text, name text, thumbnail_url text,
  created_at timestamptz, updated_at timestamptz, games_count bigint
) LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT c.id, c.slug, c.name, c.thumbnail_url, c.created_at, c.updated_at,
         COUNT(g.id) AS games_count
  FROM categories c
  LEFT JOIN games g ON g.category_id = c.id
  WHERE p_search IS NULL
     OR c.name ILIKE '%' || p_search || '%'
     OR c.slug  ILIKE '%' || p_search || '%'
  GROUP BY c.id
  ORDER BY
    CASE WHEN     p_ascending THEN COUNT(g.id) END ASC  NULLS LAST,
    CASE WHEN NOT p_ascending THEN COUNT(g.id) END DESC NULLS LAST,
    c.id ASC
  LIMIT p_limit OFFSET p_offset;
$$;

CREATE OR REPLACE FUNCTION list_tags_by_games(
  p_ascending boolean,
  p_limit    int,
  p_offset   int,
  p_search   text DEFAULT NULL
) RETURNS TABLE(
  id uuid, slug text, name text,
  created_at timestamptz, updated_at timestamptz, games_count bigint
) LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT t.id, t.slug, t.name, t.created_at, t.updated_at,
         COUNT(gt.game_id) AS games_count
  FROM tags t
  LEFT JOIN games_tags gt ON gt.tag_id = t.id
  WHERE p_search IS NULL
     OR t.name ILIKE '%' || p_search || '%'
     OR t.slug  ILIKE '%' || p_search || '%'
  GROUP BY t.id
  ORDER BY
    CASE WHEN     p_ascending THEN COUNT(gt.game_id) END ASC  NULLS LAST,
    CASE WHEN NOT p_ascending THEN COUNT(gt.game_id) END DESC NULLS LAST,
    t.id ASC
  LIMIT p_limit OFFSET p_offset;
$$;

GRANT EXECUTE ON FUNCTION list_categories_by_games(boolean, int, int, text) TO service_role;
GRANT EXECUTE ON FUNCTION list_tags_by_games(boolean, int, int, text) TO service_role;
