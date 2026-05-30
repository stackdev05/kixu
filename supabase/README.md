# Kixu — Supabase

This directory holds the canonical schema for the Kixu Postgres database, managed by the [Supabase CLI](https://supabase.com/docs/guides/cli).

```
supabase/
├── config.toml                 # local stack config (Postgres 15)
├── seed.sql                    # dev seed data (idempotent)
└── migrations/
    ├── 0001_initial_schema.sql           # tables + indexes
    ├── 0002_functions.sql                # is_admin / increment_play_count / set_updated_at
    ├── 0003_rls_policies.sql             # RLS enable + policies (anon, authenticated)
    ├── 0004_triggers.sql                 # triggers wiring the functions to tables
    ├── 0005_profile_trigger.sql          # auto-create profiles for new auth.users
    └── 0006_games_schema_refinement.sql  # games table: add mobile_platforms/instructions/developer, drop legacy fields
```

Generated TypeScript types and Supabase client factories live in [`packages/db`](../packages/db) (workspace name: `@kixu/db`).

## Prerequisites

- **Docker Desktop** running. The Supabase CLI spins up Postgres, Auth, Studio, etc. as local containers.
- Supabase CLI available on `PATH` (it is also installed as a devDependency, so `pnpm db:*` scripts will resolve via pnpm's bin).

## Common workflows

### Start the local stack

```bash
pnpm db:start
```

When it finishes, Supabase prints the local API URL, anon key, service-role key, and Studio URL. Copy those into your root `.env` (the `.env.example` shows which keys to set).

### Apply migrations + seed locally

```bash
pnpm db:reset
```

This drops the local DB, re-applies every migration in order, and runs `seed.sql`. Use it whenever migrations or `seed.sql` change.

### Create a new migration

```bash
pnpm db:migration:new <name>
```

This creates an empty `supabase/migrations/<timestamp>_<name>.sql`. Write your DDL into that file, then `pnpm db:reset` to apply it locally.

If you prefer to make edits in Studio and capture them as SQL, use `pnpm db:diff -- -f <name>` to extract the diff into a new migration file.

### Regenerate TypeScript types

After any schema change:

```bash
pnpm db:types
```

This writes the generated `Database` type to [`packages/db/src/types.ts`](../packages/db/src/types.ts). **The generated file is committed** — review the diff in PRs to confirm the schema change matches your intent.

### Link the repo to a Supabase project

Once per project (dev or prod):

```bash
supabase link --project-ref <ref>
```

`<ref>` is the project ref from the Supabase dashboard URL (e.g. `abcd1234`). The link state is stored in `supabase/.temp` and is git-ignored — every developer needs to link locally.

### Push migrations to **dev**

```bash
pnpm db:push:dev
```

Run this after linking to `kixu-dev`. It applies any unapplied migrations to the remote dev project.

### Pushing to **prod**

There is **no `db:push:prod` script — intentionally**.

Prod migrations are manual and require review:

1. Re-link to `kixu-prod` (`supabase link --project-ref <prod-ref>`).
2. Run `supabase db diff` against prod to confirm exactly what will run.
3. Run `supabase db push` only after sign-off, ideally during a low-traffic window with someone watching the database dashboard.
4. Re-link back to `kixu-dev` immediately afterwards so a future `pnpm db:push:dev` doesn't accidentally target prod.

## Bootstrapping the first admin

`admin_users` is the source of truth for the `is_admin()` check used by every admin RLS policy. It is intentionally empty after migrations run, and has no anon/authenticated RLS policies — only `service_role` can read or write it.

To bootstrap:

1. Sign up the future admin via Supabase Auth (e.g. through the portal or Studio's Auth pane).
2. Grab their `id` from `auth.users` (Studio → Authentication → Users).
3. In the SQL editor (or `psql`), run:
   ```sql
   INSERT INTO admin_users (id) VALUES ('<auth-user-uuid>');
   ```

From that moment, `is_admin(auth.uid())` returns true for that user and they have full CRUD on games/categories/tags/profiles via the admin policies.

## Re-ingest semantics (for the provider ingest pipeline — KIX-P2-06)

When the ingest pipeline re-imports games from `gamepix`, `gamedistribution`, etc., it must UPSERT on `(provider, provider_game_id)` and **only** update display + embed + provider fields:

- ✅ allowed to update: `title`, `description`, `instructions`, `developer`, `thumbnail_url`, `embed_url`, `width`, `height`, `orientation`, `mobile_platforms`, `desktop_compatible`, `provider_payload`.
- 🚫 must **never** be overwritten by re-ingest: `status`, `reviewed_at`, `reviewed_by`.

Why: if re-ingest touched `status`, a rejected game would silently resurrect as `draft` on the next sync; if it touched `reviewed_*`, every admin edit would be undone. The status workflow is the admin's domain — the ingest pipeline only owns provider-shaped fields.

Note: `embed_type`, `banner_url`, `icon_url`, `mobile_compatible`, `quality_score`, `provider_namespace`, `source_url`, `provider_published_at`, and `provider_updated_at` were removed in migration `0006` — do not reference these columns in the ingest pipeline.

## Supabase dashboard configuration

The hosted dev/prod projects need a few settings that aren't expressible as migrations:

1. **Authentication → Providers → Email**
   - Provider: **Enabled**
   - Confirm email: **Off** (MVP — no confirmation flow yet).

2. **Authentication → URL Configuration**
   - Site URL: `http://localhost:3000` (portal dev)
   - Additional redirect URLs:
     - `http://localhost:5173` (admin dev)

3. **Before going live**, append the production portal and admin URLs to the redirect URL list, and update Site URL to the production portal URL.

## Layout / conventions

- All schema lives in the `public` schema. Cross-references to Supabase Auth go to `auth.users` directly.
- UUIDs use `gen_random_uuid()` (pgcrypto ships with Supabase Postgres — no need for `uuid-ossp`).
- Every RLS policy explicitly targets `anon, authenticated` (never `public`). `service_role` bypasses RLS so the NestJS API can talk to the DB without policy friction.
- `admin_users` has RLS enabled but no policies — only `service_role` touches it directly. Authenticated users hit it transitively through the `security definer` `is_admin()` function.
