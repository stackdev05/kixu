# Kixu

Kixu is an online browser game portal. This monorepo holds the API, the admin console, the player portal, and the shared packages they consume.

## Stack

- **API** — [NestJS](https://nestjs.com) (TypeScript). Deploys to Railway.
- **Admin** — [React](https://react.dev) + [Vite](https://vite.dev) (TypeScript). Deploys to Vercel.
- **Player Portal** — [Next.js](https://nextjs.org) App Router (TypeScript). Deploys to Vercel.
- **Database & Auth** — [Supabase](https://supabase.com) (PostgreSQL).
- **Tooling** — [pnpm](https://pnpm.io) workspaces, [Turborepo](https://turbo.build/repo), Node 22.

## Folder structure

```
kixu/
├── apps/
│   ├── api/                # NestJS API (Railway)
│   ├── admin/              # React + Vite admin console (Vercel)
│   └── portal/             # Next.js player portal (Vercel)
├── packages/
│   ├── shared/             # Shared TypeScript types (User, Game, GameSession)
│   ├── db/                 # Supabase client factories + generated DB types (@kixu/db)
│   ├── eslint-config/      # Shared ESLint base config
│   └── tsconfig/           # Base / Node / React / Next.js tsconfig presets
├── supabase/               # Supabase CLI project: migrations, seed, config
├── docs/                   # Operational manuals (Docker, Supabase, ingest)
├── .github/workflows/      # CI: lint + typecheck + build on PR
├── Dockerfile              # API container image (Railway)
├── .dockerignore
├── railway.json            # Railway deploy config (Dockerfile builder + healthcheck)
├── .nvmrc                  # Node 22
├── pnpm-workspace.yaml
├── turbo.json
└── .env.example            # Root env reference (one per app too)
```

## Local setup

```bash
# 1. Use the right Node version
nvm use            # reads .nvmrc → Node 22

# 2. Install deps
pnpm install

# 3. Copy env files
cp .env.example .env
cp apps/api/.env.example apps/api/.env
cp apps/admin/.env.example apps/admin/.env
cp apps/portal/.env.example apps/portal/.env

# 4. Run everything in parallel
pnpm dev
```

`pnpm dev` runs all three apps concurrently via Turborepo:

| App    | URL                     |
| ------ | ----------------------- |
| API    | http://localhost:3001   |
| Admin  | http://localhost:5173   |
| Portal | http://localhost:3000   |

Health check: `curl http://localhost:3001/health`.

## Running an app individually

Filter by package name:

```bash
pnpm --filter @kixu/api dev
pnpm --filter @kixu/admin dev
pnpm --filter @kixu/portal dev
```

Or `cd` in and run scripts directly:

```bash
cd apps/api && pnpm dev
```

## Common scripts (root)

```bash
pnpm build       # turbo run build
pnpm lint        # turbo run lint
pnpm typecheck   # turbo run typecheck
pnpm dev         # turbo run dev (all apps in parallel)
```

## Database (Supabase)

Schema, migrations, and RLS policies live in [`supabase/`](./supabase) and are managed by the Supabase CLI. The generated TypeScript types and client factories are published in-repo as `@kixu/db` ([`packages/db`](./packages/db)).

```bash
pnpm db:start            # boot local Supabase stack (needs Docker)
pnpm db:reset            # apply migrations + seed locally
pnpm db:migration:new X  # scaffold a new migration file
pnpm db:types            # regenerate packages/db/src/types.ts from local DB
pnpm db:push:dev         # push migrations to the linked dev project
```

See [`supabase/README.md`](./supabase/README.md) for the schema content and admin bootstrap, and [`docs/SUPABASE.md`](./docs/SUPABASE.md) for the full local-stack / migration / remote-push workflow (intentionally no `db:push:prod` script — prod pushes are manual and require review).

## Deploy

### API → Railway
- Create a Railway project from this repo.
- **Builder:** Dockerfile (auto-detected via [`railway.json`](./railway.json) → uses the repo-root [`Dockerfile`](./Dockerfile)).
- The image builds only `@kixu/api` + its workspace deps via `turbo prune --docker`; no `Root directory` override is needed.
- Healthcheck: `GET /health` (configured in `railway.json`).
- Environment: set `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `SUPABASE_JWT_SECRET`, `CORS_ORIGINS`, optionally `CORS_ORIGIN_REGEX`. Railway injects `PORT` automatically; `API_PORT` is local-only.
- See [`docs/DOCKER.md`](./docs/DOCKER.md) for image internals, local build/run, and deploy troubleshooting.

### Admin → Vercel
- Import the repo into Vercel as a new project.
- **Root directory:** `apps/admin`
- Framework preset: **Vite**.
- Environment: set `VITE_API_URL` to the deployed API URL.

### Portal → Vercel
- Import the repo into Vercel as a separate project.
- **Root directory:** `apps/portal`
- Framework preset: **Next.js**.
- Environment: set `NEXT_PUBLIC_API_URL` to the deployed API URL.

## Authentication

- Email/password only at MVP. No OAuth.
- Email confirmation is **off** globally (Supabase dashboard → Authentication → Providers → Email).
- Two tiers: any signed-in user is a **player**; admins are rows in the `admin_users` table.
- The portal handles player auth, the admin app handles admin auth. Both call Supabase directly for sign-in/sign-up; the NestJS API only verifies the resulting JWTs.
- JWT verification is local — the API fetches the project's public keys from `${SUPABASE_URL}/auth/v1/.well-known/jwks.json` (cached by `jose`) and verifies access tokens with no per-request Supabase call. Admin status is queried from `admin_users` and cached in-memory for 60s per user.

### Bootstrap the first admin

1. Sign up via the admin app (or the portal) with the email that should become admin.
2. In Supabase Studio → SQL editor, run:
   ```sql
   INSERT INTO admin_users (id) VALUES ('<auth-user-uuid-from-auth.users-table>');
   ```
3. The admin check is cached for 60s in the API — restart the API or wait up to a minute for the new admin to take effect.

### Swagger docs

The NestJS API exposes Swagger UI at `/docs` when `SWAGGER_ENABLED=true` in `apps/api/.env`. Default is **off** — when disabled, `SwaggerModule` is not imported at all.

## Conventions

- TypeScript everywhere, strict mode on.
- Shared types live in `@kixu/shared` and are consumed by all three apps via workspace protocol (`"@kixu/shared": "workspace:*"`).
- ESLint and tsconfig presets live in `@kixu/eslint-config` and `@kixu/tsconfig` — extend them, don't fork.
