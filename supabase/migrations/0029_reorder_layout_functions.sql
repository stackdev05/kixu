-- Atomic bulk reorder for the landing layout tables. Each id's new position is
-- its index in the ordered array. SECURITY DEFINER so the service role applies
-- the whole update in one statement.

CREATE OR REPLACE FUNCTION public.reorder_landing_game_layout(p_ordered_ids uuid[])
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  UPDATE landing_game_layout_items
  SET position = arr.position
  FROM (
    SELECT id, ord - 1 AS position
    FROM unnest(p_ordered_ids) WITH ORDINALITY AS arr(id, ord)
  ) arr
  WHERE landing_game_layout_items.id = arr.id;
END;
$$;

CREATE OR REPLACE FUNCTION public.reorder_landing_category_layout(p_ordered_ids uuid[])
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  UPDATE landing_category_layout_items
  SET position = arr.position
  FROM (
    SELECT id, ord - 1 AS position
    FROM unnest(p_ordered_ids) WITH ORDINALITY AS arr(id, ord)
  ) arr
  WHERE landing_category_layout_items.id = arr.id;
END;
$$;
