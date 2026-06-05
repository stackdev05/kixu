-- Classification system schema.
--
-- Restores the games_categories N:M join (dropped in 0017) with classification
-- metadata, and adds the tag->category mapping, run lifecycle, and state tables.
--
-- games.category_id is kept as a denormalized pointer to each game's primary
-- category so existing read paths (list, dashboard, taxonomy sort) keep working;
-- it is synced by recalculate_game_categories() and by the admin game form.

-- ---------------------------------------------------------------------------
-- games_categories: full game<->category relationships with classification flags.
--   is_primary: the single category surfaced as games.category_id (one per game).
--   is_manual:  set by an admin; never overwritten by the calculator.
-- ---------------------------------------------------------------------------
CREATE TABLE public.games_categories (
  game_id     uuid NOT NULL REFERENCES public.games(id) ON DELETE CASCADE,
  category_id uuid NOT NULL REFERENCES public.categories(id) ON DELETE CASCADE,
  is_primary  boolean NOT NULL DEFAULT false,
  is_manual   boolean NOT NULL DEFAULT false,
  created_at  timestamptz NOT NULL DEFAULT now(),
  updated_at  timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (game_id, category_id)
);

CREATE UNIQUE INDEX games_categories_primary_uq
  ON public.games_categories(game_id) WHERE is_primary = true;

CREATE INDEX games_categories_is_manual_idx
  ON public.games_categories(is_manual) WHERE is_manual = true;

CREATE INDEX games_categories_category_id_idx
  ON public.games_categories(category_id);

CREATE TRIGGER games_categories_set_updated_at
  BEFORE UPDATE ON public.games_categories
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

ALTER TABLE public.games_categories ENABLE ROW LEVEL SECURITY;

-- Seed from the existing single-category pointer so the join reflects current
-- state immediately. These auto rows are recomputed on the first calculate run.
INSERT INTO public.games_categories (game_id, category_id, is_primary, is_manual)
SELECT id, category_id, true, false
FROM public.games
WHERE category_id IS NOT NULL
ON CONFLICT DO NOTHING;

-- ---------------------------------------------------------------------------
-- category_tag_mappings: N:1 tag -> category (nullable for unmappable tags).
-- ---------------------------------------------------------------------------
CREATE TABLE public.category_tag_mappings (
  tag_id             uuid PRIMARY KEY REFERENCES public.tags(id) ON DELETE CASCADE,
  category_id        uuid REFERENCES public.categories(id) ON DELETE SET NULL,
  is_manual_override boolean NOT NULL DEFAULT false,
  created_at         timestamptz NOT NULL DEFAULT now(),
  updated_at         timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX category_tag_mappings_category_id_idx
  ON public.category_tag_mappings(category_id) WHERE category_id IS NOT NULL;

CREATE TRIGGER category_tag_mappings_set_updated_at
  BEFORE UPDATE ON public.category_tag_mappings
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

ALTER TABLE public.category_tag_mappings ENABLE ROW LEVEL SECURITY;

-- ---------------------------------------------------------------------------
-- classification_runs: parallel run lifecycle to ingest_runs.
-- ---------------------------------------------------------------------------
CREATE TABLE public.classification_runs (
  id                  uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  kind                text NOT NULL CHECK (kind IN ('generate_incremental', 'generate_full', 'calculate')),
  status              text NOT NULL DEFAULT 'running'
                        CHECK (status IN ('running', 'success', 'partial', 'failed')),
  triggered_by        uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  started_at          timestamptz NOT NULL DEFAULT now(),
  finished_at         timestamptz,
  tags_processed      integer NOT NULL DEFAULT 0,
  tags_mapped         integer NOT NULL DEFAULT 0,
  tags_skipped        integer NOT NULL DEFAULT 0,
  games_processed     integer NOT NULL DEFAULT 0,
  games_classified    integer NOT NULL DEFAULT 0,
  games_unclassified  integer NOT NULL DEFAULT 0,
  error_message       text
);

CREATE INDEX classification_runs_kind_status_idx ON public.classification_runs(kind, status);
CREATE INDEX classification_runs_started_at_idx ON public.classification_runs(started_at DESC);

ALTER TABLE public.classification_runs ENABLE ROW LEVEL SECURITY;

-- ---------------------------------------------------------------------------
-- classification_state: singleton row tracking staleness inputs.
-- ---------------------------------------------------------------------------
CREATE TABLE public.classification_state (
  id                              integer PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  last_mapping_generated_at       timestamptz,
  last_calculation_run_at         timestamptz,
  mappings_count_at_last_calc     integer NOT NULL DEFAULT 0,
  categories_count_at_last_mapping integer NOT NULL DEFAULT 0
);

INSERT INTO public.classification_state (id) VALUES (1) ON CONFLICT DO NOTHING;

ALTER TABLE public.classification_state ENABLE ROW LEVEL SECURITY;
