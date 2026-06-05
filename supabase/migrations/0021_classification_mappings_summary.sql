-- Aggregate counts powering the classification admin UI (per-category mapped
-- tag counts, null-mapped count, unmapped count). One query, service-role only.

CREATE OR REPLACE FUNCTION public.classification_mappings_summary()
RETURNS jsonb
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT jsonb_build_object(
    'byCategory', COALESCE(
      (SELECT jsonb_object_agg(category_id, cnt)
       FROM (
         SELECT category_id, count(*) AS cnt
         FROM category_tag_mappings
         WHERE category_id IS NOT NULL
         GROUP BY category_id
       ) s),
      '{}'::jsonb
    ),
    'nullCount', (SELECT count(*) FROM category_tag_mappings WHERE category_id IS NULL),
    'mappedCount', (SELECT count(*) FROM category_tag_mappings WHERE category_id IS NOT NULL),
    'totalMappings', (SELECT count(*) FROM category_tag_mappings),
    'unmappedTagsCount',
      (SELECT count(*) FROM tags) - (SELECT count(*) FROM category_tag_mappings)
  );
$$;

REVOKE ALL ON FUNCTION public.classification_mappings_summary() FROM public;
GRANT EXECUTE ON FUNCTION public.classification_mappings_summary() TO service_role;
