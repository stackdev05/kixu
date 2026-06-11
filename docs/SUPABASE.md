# Supabase Manual — Kixu

This guide covers running the Supabase stack locally, working with
migrations, generating types, and pushing schema to remote environments
(dev / staging / prod). It complements the schema-focused
[`supabase/README.md`](../supabase/README.md) — read that one for the
content of each migration and the admin / re-ingest semantics.

Files involved:

- [`supabase/config.toml`](../supabase/config.toml) — local stack config (Postgres 15)
- [`supabase/migrations/`](../supabase/migrations) — ordered SQL migrations (canonical schema)
- [`supabase/seed.sql`](../supabase/seed.sql) — idempotent dev seed data
- [`packages/db/src/types.ts`](../packages/db/src/types.ts) — generated `Database` type, committed
- [`packages/db/src/client.ts`](../packages/db/src/client.ts) — `createServiceClient` (API) / `createBrowserClient` (admin) factories
- [`apps/portal/src/lib/supabase/`](../apps/portal/src/lib/supabase) — Next.js portal `createClient` factories (browser + server, via `@supabase/ssr`)

---

## Prerequisites

- **Docker Desktop** running — the Supabase CLI launches Postgres,
  GoTrue, PostgREST, Storage, Studio, etc. as local containers
- **Supabase CLI** — installed as a root devDependency, so all
  `pnpm db:*` scripts resolve it automatically. For ad-hoc commands
  (`supabase link`, `supabase db diff`), prefix with `pnpm exec`:
  ```bash
  pnpm exec supabase link --project-ref <ref>
  ```

---

## Project layout

```
supabase/
├── config.toml                              # local stack config (Postgres 15)
├── seed.sql                                 # dev seed data (idempotent)
└── migrations/
    ├── 0001_initial_schema.sql              # tables + indexes
    ├── 0002_functions.sql                   # is_admin / increment_play_count / set_updated_at
    ├── 0003_rls_policies.sql                # RLS enable + policies (anon, authenticated)
    ├── 0004_triggers.sql                    # triggers wiring functions to tables
    ├── 0005_profile_trigger.sql             # auto-create profiles for new auth.users
    ├── 0006_games_schema_refinement.sql     # games: add mobile_platforms/instructions/developer, drop legacy fields
    ├── 0007_categories_thumbnail.sql        # categories: add thumbnail_url
    ├── 0008_ingest_runs.sql                 # ingest_runs table
    ├── 0009_rpc_functions.sql               # increment_ingest_counter, count_games_by_tag_ids/category_ids
    ├── 0010_schema_improvements.sql         # indexes, updated_at on tags/categories, FK RESTRICT on games_categories
    ├── 0011_ingest_runs_drop_trigger.sql    # drops trigger column (manual-only ingestion)
    ├── 0012_companies.sql                   # companies table
    ├── 0013_ingest_runs_progress.sql        # adds progress integer to ingest_runs
    ├── 0014_flush_ingest_counters.sql       # flush_ingest_counters RPC
    ├── 0015_merge_functions.sql             # merge_categories / merge_tags Postgres functions
    ├── 0016_companies_rls.sql               # no-op (RLS + hardening folded into 0012_companies.sql)
    ├── 0017_games_category_direct_fk.sql    # games.category_id direct FK (denormalized primary pointer)
    ├── 0018_taxonomy_sort_by_games.sql      # list_categories_by_games / list_tags_by_games RPCs
    ├── 0019_classification_schema.sql       # games_categories join, category_tag_mappings, classification_runs/state
    ├── 0020_recalculate_function.sql        # recalculate_game_categories() deterministic classifier
    ├── 0021_classification_mappings_summary.sql  # classification_mappings_summary() RPC (admin counts)
    ├── 0022_fix_count_games_by_category.sql # recount count_games_by_category_ids via games.category_id
    ├── 0023_drop_merge_functions.sql        # drop merge_categories / merge_tags (merge removed)
    ├── 0024_public_api_indexes.sql          # partial indexes for the public (anon, published) read API
    ├── 0025_games_categories_anon_read.sql  # anon RLS read on games_categories for published games
    ├── 0026_get_related_categories.sql      # get_related_categories() co-occurrence RPC (anon)
    ├── 0027_landing_layout.sql              # landing_layout_items table (admin-managed mosaic)
    ├── 0028_split_landing_layout.sql        # split into landing_game/category_layout_items
    ├── 0029_reorder_layout_functions.sql    # reorder_landing_*_layout() atomic bulk-reorder RPCs
    ├── 0030_rename_company_to_developer.sql # rename companies→developers, games.company_id→developer_id
    ├── 0031_developers_merge_by_slug.sql    # aggregate developers by slug across providers
    └── 0032_pg_trgm_search.sql              # pg_trgm extension + GIN trigram index + search_games_trigram() RPC
```

---

## Local stack

### Start

```bash
pnpm db:start
```

When ready, the CLI prints local endpoints + keys:

| Service   | Default URL                |
| --------- | -------------------------- |
| API       | `http://127.0.0.1:54321`   |
| DB        | `postgres://...:54322/...` |
| Studio    | `http://127.0.0.1:54323`   |
| Inbucket  | `http://127.0.0.1:54324`   |

Copy the printed `anon` / `service_role` / `JWT secret` values into your
local `.env` files:

- [`apps/api/.env.example`](../apps/api/.env.example) → `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `SUPABASE_JWT_SECRET`
- [`apps/portal/.env.example`](../apps/portal/.env.example) → `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- [`apps/admin/.env.example`](../apps/admin/.env.example) → `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`

### Stop

```bash
pnpm db:stop
```

### Reset

```bash
pnpm db:reset
```

Drops the local DB, re-runs every migration in order, then runs
`seed.sql`. Use this whenever migrations or the seed file change.

---

## Migrations workflow

### Create a new migration

```bash
pnpm db:migration:new <slug>
```

Creates an empty `supabase/migrations/<timestamp>_<slug>.sql`. Write the
DDL into that file, then:

```bash
pnpm db:reset    # apply locally + seed
```

### Capture changes from Studio as SQL

If you prefer to make edits in Studio and snapshot them:

```bash
pnpm db:diff -- -f <slug>
```

This compares the running DB to the migrations directory and writes the
diff into a new migration file.

### Migration rules

- Migrations are **append-only**. Never edit a migration after it has
  been pushed to a shared environment (dev / staging / prod). To change
  prior behavior, write a new migration that supersedes it.
- Use `IF EXISTS` / `IF NOT EXISTS` defensively — migrations may run
  against partially seeded environments.
- RLS policies always target `anon, authenticated` (never `public`).
- See [`supabase/README.md`](../supabase/README.md) for the re-ingest /
  status invariants that must be preserved.

---

## Generated TypeScript types

After **any** schema change:

```bash
pnpm db:types
```

This writes `packages/db/src/types.ts` from the **local** running DB.
The generated file is committed — review the diff in PRs to confirm the
schema change matches your intent.

Consumed by:

- [`@kixu/db`](../packages/db) → typed `KixuSupabaseClient` returned by the factories
- `@kixu/api` (via `import { createServiceClient }`)
- `@kixu/portal` and `@kixu/admin` (via the browser/server client factories)

---

## Linking & remote pushes

### Link the repo to a Supabase project

Once per machine, per environment:

```bash
pnpm exec supabase link --project-ref <ref>
```

`<ref>` is the project ref from the dashboard URL (e.g. `abcd1234`).
Link state is stored under `supabase/.temp/` and is git-ignored.

To see which project you're currently linked to:

```bash
cat supabase/.temp/linked-project.json
```

### Push migrations to **dev**

```bash
pnpm db:push:dev
```

Pushes any unapplied migrations to the linked remote project. Run only
when you're sure `.temp/linked-project.json` points at the dev project.

### Push migrations to **staging**

Staging is the `develop`-branch environment that fronts the deployed
Railway API. Use the same flow as dev — relink first, then push:

```bash
pnpm exec supabase link --project-ref <staging-ref>
pnpm exec supabase db push
```

### Push migrations to **prod**

There is **no `db:push:prod` script — intentionally**. Prod requires a
manual review pass:

1. `pnpm exec supabase link --project-ref <prod-ref>`
2. `pnpm exec supabase db diff` — confirm exactly what will run
3. After sign-off + during low-traffic window: `pnpm exec supabase db push`
4. **Re-link back to dev immediately** so future
   `pnpm db:push:dev` doesn't accidentally target prod.

### Pull schema from a remote (rarely)

If a remote project drifted (e.g. someone made a hand-edit in Studio),
sync the schema back into the repo:

```bash
pnpm exec supabase db pull
```

Then commit the resulting migration. Treat the new file the same as any
hand-written migration — review carefully.

---

## Dashboard configuration

The hosted projects need a few settings that aren't expressible in
migrations:

### Authentication → Providers → Email

- **Enabled** — yes
- **Confirm email** — off (MVP; no confirmation flow yet)

### Authentication → URL Configuration

| Environment | Site URL                      | Additional redirect URLs                            |
| ----------- | ----------------------------- | --------------------------------------------------- |
| dev / staging | `http://localhost:3000`     | `http://localhost:5173`                             |
| prod        | `https://kixu.com`            | `https://admin.kixu.com`                            |

Before going live, append the prod portal + admin URLs to the redirect
list **and** flip Site URL to the prod portal URL.

### Bootstrapping the first admin

`admin_users` is empty after migrations run and has no anon/authenticated
RLS policies — only `service_role` can write to it. To add the first
admin:

1. Sign up the user via the portal or Studio → Authentication → Users
2. Copy their `id` from `auth.users`
3. In the SQL editor (or `psql`):
   ```sql
   INSERT INTO admin_users (id) VALUES ('<auth-user-uuid>');
   ```

From that moment, `is_admin(auth.uid())` returns true for that user.

---

## Env vars at deploy time

The Railway-deployed API consumes these (see
[`docs/DOCKER.md`](DOCKER.md) for the runtime side):

| Variable                    | Where it comes from                                | Notes                                       |
| --------------------------- | --------------------------------------------------- | ------------------------------------------- |
| `SUPABASE_URL`              | Dashboard → Settings → API → Project URL            | e.g. `https://abcd1234.supabase.co`         |
| `SUPABASE_SERVICE_ROLE_KEY` | Dashboard → Settings → API → service_role secret    | **Server-only** — never expose to a browser |
| `SUPABASE_JWT_SECRET`       | Dashboard → Settings → API → JWT Settings           | Used by `AuthService` to verify tokens      |

Web apps (portal, admin) only need the **anon** key — never the service
role key.

---

## Troubleshooting

### `supabase start` fails because Docker isn't running

Start Docker Desktop. On Linux: `systemctl start docker`.

### `Migration <name> already applied` on push

Someone already pushed that migration (or it ran via `db:reset` against
a remote — which shouldn't happen). Check the migration history table:

```sql
SELECT * FROM supabase_migrations.schema_migrations ORDER BY version;
```

### `Database types.ts` diff is unexpectedly huge

`pnpm db:types` reflects the **current local DB**. If you didn't
`pnpm db:reset` after pulling, the local schema is stale. Reset and
regenerate:

```bash
pnpm db:reset
pnpm db:types
```

### Linked to the wrong project

```bash
cat supabase/.temp/linked-project.json   # which one am I on?
pnpm exec supabase link --project-ref <correct-ref>
```

### Need to nuke local state

```bash
pnpm db:stop
docker volume ls | grep supabase         # confirm volumes
docker volume rm <volume-name>           # for each one
pnpm db:start
```

This drops Postgres data and storage. Migrations + seed will rerun on
next `db:reset`.

### Re-ingest pipeline overwrote `status` / `reviewed_*`

That's a bug. The ingest pipeline must UPSERT on
`(provider, provider_game_id)` and only update display + embed + provider
fields. See the "Re-ingest semantics" section of
[`supabase/README.md`](../supabase/README.md) for the allowed/forbidden
column list.
