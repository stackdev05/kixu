CREATE OR REPLACE FUNCTION merge_categories(
  p_source_ids uuid[],
  p_target_id uuid
) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_games_affected integer;
  v_to_delete uuid[];
BEGIN
  IF NOT EXISTS (SELECT 1 FROM categories WHERE id = p_target_id) THEN
    RAISE EXCEPTION 'Target category not found' USING ERRCODE = '22023';
  END IF;

  SELECT ARRAY(SELECT unnest(p_source_ids) EXCEPT SELECT p_target_id) INTO v_to_delete;

  IF array_length(v_to_delete, 1) IS NULL THEN
    RETURN jsonb_build_object('gamesAffected', 0, 'deletedIds', '[]'::jsonb);
  END IF;

  INSERT INTO games_categories (game_id, category_id)
    SELECT DISTINCT gc.game_id, p_target_id
    FROM games_categories gc
    WHERE gc.category_id = ANY(v_to_delete)
  ON CONFLICT (game_id, category_id) DO NOTHING;

  SELECT count(DISTINCT game_id) INTO v_games_affected
  FROM games_categories WHERE category_id = ANY(v_to_delete);

  DELETE FROM games_categories WHERE category_id = ANY(v_to_delete);
  DELETE FROM categories WHERE id = ANY(v_to_delete);

  RETURN jsonb_build_object('gamesAffected', v_games_affected, 'deletedIds', to_jsonb(v_to_delete));
END;
$$;

CREATE OR REPLACE FUNCTION merge_tags(
  p_source_ids uuid[],
  p_target_id uuid
) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_games_affected integer;
  v_to_delete uuid[];
BEGIN
  IF NOT EXISTS (SELECT 1 FROM tags WHERE id = p_target_id) THEN
    RAISE EXCEPTION 'Target tag not found' USING ERRCODE = '22023';
  END IF;

  SELECT ARRAY(SELECT unnest(p_source_ids) EXCEPT SELECT p_target_id) INTO v_to_delete;

  IF array_length(v_to_delete, 1) IS NULL THEN
    RETURN jsonb_build_object('gamesAffected', 0, 'deletedIds', '[]'::jsonb);
  END IF;

  INSERT INTO games_tags (game_id, tag_id)
    SELECT DISTINCT gt.game_id, p_target_id
    FROM games_tags gt
    WHERE gt.tag_id = ANY(v_to_delete)
  ON CONFLICT (game_id, tag_id) DO NOTHING;

  SELECT count(DISTINCT game_id) INTO v_games_affected
  FROM games_tags WHERE tag_id = ANY(v_to_delete);

  DELETE FROM games_tags WHERE tag_id = ANY(v_to_delete);
  DELETE FROM tags WHERE id = ANY(v_to_delete);

  RETURN jsonb_build_object('gamesAffected', v_games_affected, 'deletedIds', to_jsonb(v_to_delete));
END;
$$;

GRANT EXECUTE ON FUNCTION merge_categories(uuid[], uuid) TO service_role;
GRANT EXECUTE ON FUNCTION merge_tags(uuid[], uuid) TO service_role;
