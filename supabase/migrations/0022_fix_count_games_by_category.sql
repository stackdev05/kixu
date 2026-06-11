-- count_games_by_category_ids predated the move to a direct games.category_id
-- pointer (0017) and still counted the old games_categories join. Restoring that
-- join (0019) made it count primary+secondary rows, which overcounts "games in
-- category". Recount via games.category_id so it matches list_categories_by_games.

CREATE OR REPLACE FUNCTION public.count_games_by_category_ids(p_category_ids uuid[])
RETURNS TABLE(category_id uuid, game_count bigint)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT g.category_id, count(*)::bigint AS game_count
  FROM public.games g
  WHERE g.category_id = ANY(p_category_ids)
  GROUP BY g.category_id;
$$;

GRANT EXECUTE ON FUNCTION public.count_games_by_category_ids(uuid[]) TO service_role;
