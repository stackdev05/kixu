-- Allow the public (anon) API to read game<->category links for published
-- games. The join table was restored in 0019 with RLS enabled but no anon
-- policy, so the public service could only see games.category_id (the primary
-- pointer). Reading secondary categories needs this policy.
--
-- Mirrors the original 0003 policy that existed before 0017 dropped the table.

CREATE POLICY "anon and authenticated can read links for published games"
  ON public.games_categories
  FOR SELECT
  TO anon, authenticated
  USING (
    EXISTS (
      SELECT 1
        FROM public.games
       WHERE games.id = games_categories.game_id
         AND games.status = 'published'
    )
  );
