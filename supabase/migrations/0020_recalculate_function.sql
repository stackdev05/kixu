-- Deterministic game classification.
--
-- Recomputes auto (is_manual = false) game<->category links from the current
-- tag mappings, preserving every admin-set (is_manual = true) row. Also syncs
-- games.category_id to each game's primary category so existing read paths stay
-- correct. Pure SQL — no AI — and fast enough to run for the whole catalog.

CREATE OR REPLACE FUNCTION public.recalculate_game_categories()
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_games_processed integer;
  v_games_classified integer;
  v_games_unclassified integer;
BEGIN
  -- Drop only auto rows; admin choices are preserved.
  DELETE FROM games_categories WHERE is_manual = false;

  WITH category_popularity AS (
    SELECT category_id, count(*) AS games_count
    FROM games_categories
    WHERE is_manual = true
    GROUP BY category_id
  ),
  -- Tally category votes per game from its mapped tags, ignoring pairs an admin
  -- already pinned manually (admin always wins).
  game_category_votes AS (
    SELECT
      gt.game_id,
      ctm.category_id,
      count(*) AS vote_count
    FROM games_tags gt
    JOIN category_tag_mappings ctm ON ctm.tag_id = gt.tag_id
    WHERE ctm.category_id IS NOT NULL
      AND NOT EXISTS (
        SELECT 1 FROM games_categories gc
        WHERE gc.game_id = gt.game_id
          AND gc.category_id = ctm.category_id
          AND gc.is_manual = true
      )
    GROUP BY gt.game_id, ctm.category_id
  ),
  -- Rank categories per game; tiebreak by overall popularity then category_id.
  ranked AS (
    SELECT
      gcv.game_id,
      gcv.category_id,
      gcv.vote_count,
      row_number() OVER (
        PARTITION BY gcv.game_id
        ORDER BY gcv.vote_count DESC, coalesce(cp.games_count, 0) DESC, gcv.category_id
      ) AS rank
    FROM game_category_votes gcv
    LEFT JOIN category_popularity cp ON cp.category_id = gcv.category_id
  )
  INSERT INTO games_categories (game_id, category_id, is_primary, is_manual)
  SELECT
    ranked.game_id,
    ranked.category_id,
    -- A game with a manual primary keeps it; otherwise rank 1 is primary.
    (ranked.rank = 1 AND NOT EXISTS (
      SELECT 1 FROM games_categories gc
      WHERE gc.game_id = ranked.game_id AND gc.is_primary = true AND gc.is_manual = true
    )) AS is_primary,
    false
  FROM ranked
  WHERE NOT EXISTS (
    SELECT 1 FROM games_categories gc
    WHERE gc.game_id = ranked.game_id AND gc.category_id = ranked.category_id
  );

  -- Sync the denormalized primary pointer on games for existing read paths.
  UPDATE games g
  SET category_id = gc.category_id
  FROM games_categories gc
  WHERE gc.game_id = g.id
    AND gc.is_primary = true
    AND g.category_id IS DISTINCT FROM gc.category_id;

  UPDATE games g
  SET category_id = NULL
  WHERE g.category_id IS NOT NULL
    AND NOT EXISTS (
      SELECT 1 FROM games_categories gc
      WHERE gc.game_id = g.id AND gc.is_primary = true
    );

  SELECT count(*) INTO v_games_processed FROM games;
  SELECT count(DISTINCT game_id) INTO v_games_classified
    FROM games_categories WHERE is_primary = true;
  v_games_unclassified := v_games_processed - v_games_classified;

  RETURN jsonb_build_object(
    'gamesProcessed', v_games_processed,
    'gamesClassified', v_games_classified,
    'gamesUnclassified', v_games_unclassified
  );
END;
$$;

REVOKE ALL ON FUNCTION public.recalculate_game_categories() FROM public;
GRANT EXECUTE ON FUNCTION public.recalculate_game_categories() TO service_role;
