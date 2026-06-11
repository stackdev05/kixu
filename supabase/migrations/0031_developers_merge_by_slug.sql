-- Publicly, a developer is identified by slug: the same studio can exist under
-- multiple providers (developers keeps UNIQUE(provider, slug)), and the public
-- index/detail should aggregate games across those provider rows. Drop the global
-- slug-unique index added in 0030 (it forbade cross-provider duplicates) and group
-- the index RPC by slug so counts are totalled across providers.

DROP INDEX IF EXISTS public.developers_slug_key;

CREATE OR REPLACE FUNCTION public.list_developers_with_counts()
RETURNS TABLE (
  id uuid,
  slug text,
  name text,
  games_count bigint
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT (array_agg(d.id ORDER BY d.name))[1] AS id, d.slug, min(d.name) AS name,
         count(g.id) AS games_count
  FROM developers d
  JOIN games g ON g.developer_id = d.id AND g.status = 'published'
  GROUP BY d.slug
  ORDER BY min(d.name) ASC;
$$;
