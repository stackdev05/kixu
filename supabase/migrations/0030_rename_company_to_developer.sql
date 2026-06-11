-- Rename company -> developer everywhere in the schema: the companies table
-- becomes developers and games.company_id becomes developer_id, along with their
-- constraints, indexes, trigger and RLS policies. Developer slugs are globally
-- unique, so a global unique index is added to support /developers/:slug URLs.

ALTER TABLE public.companies RENAME TO developers;
ALTER TABLE public.games RENAME COLUMN company_id TO developer_id;

ALTER TABLE public.developers RENAME CONSTRAINT companies_pkey TO developers_pkey;
ALTER TABLE public.developers RENAME CONSTRAINT companies_provider_check TO developers_provider_check;
ALTER TABLE public.developers RENAME CONSTRAINT companies_provider_slug_key TO developers_provider_slug_key;
ALTER TABLE public.games RENAME CONSTRAINT games_company_id_fkey TO games_developer_id_fkey;

ALTER INDEX public.companies_provider_idx RENAME TO developers_provider_idx;
ALTER INDEX public.games_company_id_idx RENAME TO games_developer_id_idx;

ALTER TRIGGER companies_set_updated_at ON public.developers RENAME TO developers_set_updated_at;

ALTER POLICY "anyone can read companies" ON public.developers RENAME TO "anyone can read developers";
ALTER POLICY "admins can manage companies" ON public.developers RENAME TO "admins can manage developers";

CREATE UNIQUE INDEX developers_slug_key ON public.developers(slug);

-- Developers that have at least one published game, with that count, name-ordered.
-- SECURITY DEFINER so the anon role can call it (only published games are counted).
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
  SELECT d.id, d.slug, d.name, count(g.id) AS games_count
  FROM developers d
  JOIN games g ON g.developer_id = d.id AND g.status = 'published'
  GROUP BY d.id, d.slug, d.name
  ORDER BY d.name ASC;
$$;
