# Docker Manual — Kixu API

This guide covers building, running, debugging, and deploying the Kixu API
container. The image packages **only** `@kixu/api` (NestJS) and its workspace
deps (`@kixu/db`, `@kixu/shared`), produced via `turbo prune --docker`.

Files involved:

- [`Dockerfile`](../Dockerfile) — multi-stage build (pruner → installer → runner)
- [`.dockerignore`](../.dockerignore) — excludes `node_modules`, build artifacts, `.env`, etc.
- [`railway.json`](../railway.json) — Railway deploy config

---

## Image layout

| Stage       | Base              | Purpose                                                                    |
| ----------- | ----------------- | -------------------------------------------------------------------------- |
| `pruner`    | `node:22-alpine`  | Runs `turbo prune @kixu/api --docker` to produce a minimal subgraph         |
| `installer` | `node:22-alpine`  | Installs all deps + runs `turbo run build --filter=@kixu/api`              |
| `runner`    | `node:22-alpine`  | Prod-only `pnpm install` + copies compiled outputs; runs as non-root `kixu` |

The runner exposes port `3001` and runs `node apps/api/dist/main.js`.

---

## Local build & run

All commands are executed from the repo root.

### Build the image

```bash
docker build -t kixu-api:local .
```

The first build is slow (cold pnpm install). Subsequent builds reuse the
Docker layer cache — only the `installer` build step re-runs when source
changes.

To force a clean rebuild:

```bash
docker build --no-cache -t kixu-api:local .
```

### Run against your local `.env`

```bash
docker run --rm -p 3001:3001 --env-file apps/api/.env kixu-api:local
```

Flags:

- `--rm` — auto-remove the container when it stops
- `-p 3001:3001` — map host → container port
- `--env-file apps/api/.env` — pass env vars from your local file (never bake
  into the image)

If your `.env` points at a Supabase instance on your host (e.g.
`SUPABASE_URL=http://127.0.0.1:54321`), the container's loopback won't reach
it. Either use the host gateway:

```bash
docker run --rm \
  -p 3001:3001 \
  --add-host=host.docker.internal:host-gateway \
  -e SUPABASE_URL=http://host.docker.internal:54321 \
  --env-file apps/api/.env \
  kixu-api:local
```

…or, on Linux only, run with the host network:

```bash
docker run --rm --network=host --env-file apps/api/.env kixu-api:local
```

### Simulate Railway's `PORT` injection

Railway injects `PORT` at runtime. The API resolves
`PORT → API_PORT → 3001`, so:

```bash
docker run --rm -e PORT=8080 -p 8080:8080 --env-file apps/api/.env kixu-api:local
```

### Detached / named runs

For long-lived local runs (so you can stop/restart at will):

```bash
docker run -d --name kixu-api -p 3001:3001 --env-file apps/api/.env kixu-api:local
```

---

## Verify it works

### Health check

```bash
curl -s http://localhost:3001/health | jq .
# → { "status": "ok", "uptime": 1.23, "sharedTypesOk": true }
```

This is the same endpoint Railway uses for its healthcheck
(`railway.json → deploy.healthcheckPath`).

### Swagger (if `SWAGGER_ENABLED=true`)

Open <http://localhost:3001/docs> in a browser.

### Tail logs

```bash
docker logs -f kixu-api          # detached run
# or, for a foregrounded run, logs print to your terminal already
```

### Open a shell in the running container

```bash
docker exec -it kixu-api sh
```

Useful to inspect `node_modules` layout, env vars (`printenv`), or run
`node -e "..."` snippets.

---

## Stop, remove, clean up

### Stop a running container

```bash
docker stop kixu-api
```

`docker run --rm` runs auto-clean. For named runs, also remove:

```bash
docker rm kixu-api
```

### Remove the image

```bash
docker rmi kixu-api:local
```

### Prune dangling layers (frees disk after many rebuilds)

```bash
docker builder prune          # build cache
docker image prune            # dangling images
docker system prune -af       # nuclear: everything unused
```

---

## Deployment — Railway

The repo includes [`railway.json`](../railway.json):

```json
{
  "build": { "builder": "DOCKERFILE", "dockerfilePath": "Dockerfile" },
  "deploy": {
    "healthcheckPath": "/health",
    "healthcheckTimeout": 30,
    "restartPolicyType": "ON_FAILURE",
    "restartPolicyMaxRetries": 5
  }
}
```

Railway detects this config automatically, builds the image with our
Dockerfile, and treats `/health` as the deploy readiness probe.

### Required env vars (set in Railway dashboard)

| Variable                    | Notes                                                                 |
| --------------------------- | --------------------------------------------------------------------- |
| `SUPABASE_URL`              | Project URL                                                           |
| `SUPABASE_SERVICE_ROLE_KEY` | Service-role key — server-only                                        |
| `SUPABASE_JWT_SECRET`       | For JWT verification                                                  |
| `CORS_ORIGINS`              | Comma-separated exact origins (e.g. `https://kixu.com,https://admin.kixu.com`) |
| `CORS_ORIGIN_REGEX`         | Optional regex for Vercel preview URLs (e.g. `^https:\/\/.*\.vercel\.app$`) |
| `SWAGGER_ENABLED`           | `true` for staging, leave unset on prod                               |

`PORT` is auto-injected by Railway — do **not** set it manually.

`API_PORT` is local-only and ignored when `PORT` is present.

### Promoting `develop` → staging

This monorepo deploys `develop` to Railway staging. To ship:

1. Merge feature branch → `develop`
2. Railway picks up the push, builds via Dockerfile, runs healthcheck
3. Monitor in the Railway dashboard (build logs + deploy logs)

If the healthcheck fails 5 times (`restartPolicyMaxRetries`), the deploy
is marked failed and the previous revision keeps serving traffic.

---

## Troubleshooting

### `Cannot find module '@kixu/db'` during build

`@kixu/db` is built by turbo before `@kixu/api`. If you see this error in the
`installer` stage:

- Make sure `**/*.tsbuildinfo` is excluded in `.dockerignore`. Stale
  buildinfo files from the host filesystem make `tsc --incremental` skip
  emit, leaving `packages/db/dist/` empty.
- Confirm with: `docker build --progress=plain --no-cache -t kixu-api:local .`
  and look for `@kixu/db:build` output.

### Container starts then immediately exits

- Missing env var (likely `SUPABASE_URL` or `SUPABASE_SERVICE_ROLE_KEY`) —
  `AuthService.onModuleInit` throws on boot. Check `docker logs <id>`.
- Port collision — another process holds `3001`. Pick a different host port:
  `-p 4001:3001`.

### CORS rejects a legitimate origin

The API allows three sources only:

1. Hard-coded dev origins: `http://localhost:3000`, `http://localhost:5173`
2. `CORS_ORIGINS` (comma-separated, exact match)
3. `CORS_ORIGIN_REGEX` (one regex, full-match style)

If a preview URL fails, widen `CORS_ORIGIN_REGEX` rather than appending to
`CORS_ORIGINS`.

### Build is slow

- The `pnpm install` step is the bottleneck. It is cached against
  `out/json/` (just package.jsons + lockfile). Editing source files does
  **not** invalidate the install cache.
- For repeated cold builds (CI), consider enabling Docker BuildKit cache
  mounts — not configured here yet.

### Inspect the final image

```bash
docker run --rm -it --entrypoint sh kixu-api:local
# inside the container:
ls apps/api/dist
ls packages/db/dist
node --version       # → v22.x
whoami               # → kixu (non-root)
```
