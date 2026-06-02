CREATE TABLE companies (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  provider text NOT NULL CHECK (provider IN ('gamepix','gamedistribution','gamemonetize','manual')),
  slug text NOT NULL,
  name text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (provider, slug)
);

CREATE INDEX companies_provider_idx ON companies(provider);

CREATE TRIGGER companies_set_updated_at
  BEFORE UPDATE ON companies
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

ALTER TABLE companies ENABLE ROW LEVEL SECURITY;

ALTER TABLE games
  ADD COLUMN company_id uuid REFERENCES companies(id) ON DELETE SET NULL;

CREATE INDEX games_company_id_idx ON games(company_id) WHERE company_id IS NOT NULL;

ALTER TABLE games DROP COLUMN developer;
