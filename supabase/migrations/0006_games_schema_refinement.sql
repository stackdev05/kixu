ALTER TABLE games ADD COLUMN instructions text;
ALTER TABLE games ADD COLUMN developer text;
ALTER TABLE games ADD COLUMN mobile_platforms text[] NOT NULL DEFAULT '{}'
  CHECK (mobile_platforms <@ ARRAY['ios','android']::text[]);

ALTER TABLE games DROP COLUMN mobile_compatible;
ALTER TABLE games DROP COLUMN banner_url;
ALTER TABLE games DROP COLUMN icon_url;
ALTER TABLE games DROP COLUMN embed_type;
ALTER TABLE games DROP COLUMN quality_score;
ALTER TABLE games DROP COLUMN provider_namespace;
ALTER TABLE games DROP COLUMN source_url;
ALTER TABLE games DROP COLUMN provider_published_at;
ALTER TABLE games DROP COLUMN provider_updated_at;

DROP INDEX IF EXISTS games_quality_score_idx;
