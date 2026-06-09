-- Related categories for a category page, by co-occurrence: other categories
-- that share games with the given category, ranked by how often they co-occur.
-- SECURITY DEFINER so the anon role can call it (bypasses RLS like the
-- classification RPCs); only published games are counted.

CREATE OR REPLACE FUNCTION public.get_related_categories(p_category_id uuid, p_limit integer DEFAULT 6)
RETURNS TABLE (
  id uuid,
  slug text,
  name text,
  thumbnail text,
  games_count bigint
)
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT c.id, c.slug, c.name, c.thumbnail_url AS thumbnail,
    (SELECT count(*) FROM games_categories gc3
       JOIN games g3 ON g3.id = gc3.game_id
       WHERE gc3.category_id = c.id AND gc3.is_primary = true AND g3.status = 'published') AS games_count
  FROM games_categories gc1
  JOIN games_categories gc2 ON gc2.game_id = gc1.game_id AND gc2.category_id != gc1.category_id
  JOIN games g ON g.id = gc1.game_id
  JOIN categories c ON c.id = gc2.category_id
  WHERE gc1.category_id = p_category_id
    AND gc1.is_primary = true
    AND g.status = 'published'
  GROUP BY c.id, c.slug, c.name, c.thumbnail_url
  ORDER BY count(*) DESC
  LIMIT p_limit;
$$;
