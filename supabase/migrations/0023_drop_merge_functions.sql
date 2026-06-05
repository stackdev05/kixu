-- Taxonomy merge was removed: categories are now derived from tags via
-- classification, and merge_categories was lossy under the games.category_id /
-- games_categories / category_tag_mappings schema. Drop both merge RPCs.

DROP FUNCTION IF EXISTS public.merge_categories(uuid[], uuid);
DROP FUNCTION IF EXISTS public.merge_tags(uuid[], uuid);
