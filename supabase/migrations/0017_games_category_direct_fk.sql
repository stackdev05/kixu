-- Games now reference a single category directly (1:N), replacing the N:M games_categories join.

ALTER TABLE games ADD COLUMN category_id uuid REFERENCES categories(id) ON DELETE SET NULL;
CREATE INDEX games_category_id_idx ON games(category_id) WHERE category_id IS NOT NULL;

-- Migrate existing data: keep the first linked category per game (oldest link wins).
UPDATE games g
SET category_id = (
  SELECT gc.category_id
  FROM games_categories gc
  WHERE gc.game_id = g.id
  ORDER BY gc.created_at
  LIMIT 1
)
WHERE EXISTS (SELECT 1 FROM games_categories gc WHERE gc.game_id = g.id);

-- Drop the join table (cascades its FK constraints, indexes, and RLS policies).
DROP TABLE IF EXISTS games_categories;
