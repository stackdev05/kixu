# Game Ingestion Pipeline

Kixu ingests game catalogs from third-party providers into the `games` table. Each provider has its own ingest run that normalises raw feed data into a common schema, deduplicates by `(provider, providerGameId)`, and links games to taxonomy (categories + tags).

---

## Table of contents

1. [Architecture overview](#1-architecture-overview)
2. [Database schema](#2-database-schema)
3. [Providers](#3-providers)
   - [GamePix](#gamepix)
   - [GameMonetize](#gamemonetize)
   - [GameDistribution](#gamedistribution)
4. [Shared services](#4-shared-services)
5. [HTTP API](#5-http-api)
6. [Admin UI](#6-admin-ui)
7. [Adding a new provider](#7-adding-a-new-provider)
8. [Deployment notes](#8-deployment-notes)

---

## 1. Architecture overview

```
POST /admin/ingest/runs { provider, [file] }
        │
        ▼
IngestController          validates input, parses file for GD
        │
        ▼
IngestService.startRun()  concurrent-run guard → creates ingest_runs row
        │ fire-and-forget (returns 202 immediately)
        ▼
IngestProvider.run(runId, input?)
        │
        ├── fetch / parse feed
        ├── for each item:
        │     UpsertService.upsert(normalizedGame)
        │       └── SELECT existing by (provider, providerGameId)
        │           ├── INSERT new  → SlugService + TaxonomyService
        │           └── UPDATE existing (preserves status, slug, play_count)
        └── RunRecorderService  (counters + final status)
```

All ingest runs are **fire-and-forget**: the POST returns `202 Accepted` with the `runId`, and the actual work runs in the background. Progress is visible by polling `GET /admin/ingest/runs/:id`.

---

## 2. Database schema

### `ingest_runs`

Tracks one execution of a provider ingest.

| Column | Type | Description |
|--------|------|-------------|
| `id` | `uuid` | Primary key |
| `provider` | `text` | `gamepix` \| `gamedistribution` \| `gamemonetize` |
| `status` | `text` | `running` \| `success` \| `partial` \| `failed` |
| `triggered_by` | `uuid` | Admin user ID (FK → `auth.users`) |
| `started_at` | `timestamptz` | Set on insert |
| `finished_at` | `timestamptz` | Set when run completes |
| `games_inserted` | `integer` | New rows written |
| `games_updated` | `integer` | Existing rows updated |
| `games_skipped` | `integer` | Items skipped (validation failure / upsert error) |
| `progress` | `integer` | Completion percentage 0–100; updated in real time during the run |
| `error_message` | `text` | Populated only when `status = 'failed'` |

**Status semantics**

| Status | Meaning |
|--------|---------|
| `running` | In progress |
| `success` | Completed, `games_skipped = 0` |
| `partial` | Completed, but at least one item was skipped |
| `failed` | Feed fetch or top-level parse error; no items were committed |

RLS is enabled; only `service_role` can read/write this table. The admin API uses the service role key for all ingest operations.

### Postgres RPC functions

| Function | Migration | Purpose |
|----------|-----------|---------|
| `increment_ingest_counter(run_id, col, amount)` | `0009` | Atomic single-UPDATE counter increment (no read-modify-write race) |
| `count_games_by_tag_ids(tag_ids[])` | `0009` | Grouped `COUNT(*) GROUP BY tag_id` — replaces N parallel HEAD requests per page view |
| `count_games_by_category_ids(category_ids[])` | `0009` | Same for categories |
| `flush_ingest_counters(run_id, inserted, updated, skipped, progress)` | `0014` | Single-UPDATE that atomically writes all three counters plus `progress` — replaces 3–4 separate RPC calls per batch flush |
| `merge_categories(source_ids[], target_id)` | `0015` | Rewires game links, deletes source categories — runs atomically in one implicit transaction |
| `merge_tags(source_ids[], target_id)` | `0015` | Same for tags |

---

## 3. Providers

### GamePix

| Property | Value |
|----------|-------|
| Source | Remote paginated JSON feed |
| URL | `https://feeds.gamepix.com/v2/json?sid=...&pagination=96&page=1` |
| Auth | SID parameter (env: configured in `gamepix.config.ts`) |
| Pagination | `next_url` field in response; 200ms delay between pages |
| Batch flush | Per page (~96 items) |

**Feed structure**

```json
{
  "next_url": "https://...",
  "items": [
    { "id": "abc", "title": "...", "url": "...", "image": "...", ... }
  ]
}
```

**Normalization**

- `thumbnailUrl` — appends `?w=320` to the image URL
- `orientation` — taken directly from feed (`landscape` / `portrait`)
- `categoryNames` — single `category` field
- `tagNames` — empty (GamePix has no tag data)
- `mobilePlatforms` — hardcoded `['ios', 'android']`

---

### GameMonetize

| Property | Value |
|----------|-------|
| Source | Remote flat JSON array (single request) |
| URL | `https://gamemonetize.com/feed.php?format=0` |
| Auth | None |
| HTTP timeout | 120 s (large payload) |
| Batch flush | Every 500 items |

**Feed structure**

```json
[
  {
    "id": "12345",
    "title": "...",
    "description": "...",
    "instructions": "...",
    "url": "https://...",
    "category": "Puzzle",
    "tags": "arcade,puzzle,casual",
    "thumb": "https://...",
    "width": "800",
    "height": "600"
  }
]
```

**Normalization**

- `description` / `instructions` — HTML entity decoded via `he.decode()`
- `thumbnailUrl` — `item.thumb`
- `width` / `height` — parsed from strings to integers
- `orientation` — inferred: `width >= height → landscape`, else `portrait`
- `categoryNames` — single `category` field
- `tagNames` — `tags` split on comma
- `mobilePlatforms` — hardcoded `['ios', 'android']`

---

### GameDistribution

| Property | Value |
|----------|-------|
| Source | Admin-uploaded JSON file (in-memory, never persisted) |
| Max upload size | 100 MB |
| Content type | `application/json` / `.json` extension |
| Dedup | By `Id` across all segments (first occurrence wins) |
| Batch flush | Every 200 items |

**File structure**

```json
{
  "input": { "mobile_ready": null },
  "segments": [
    {
      "title": "Specially for you",
      "count": 21363,
      "hits": [
        {
          "Id": "da854bd614dd4fcbb4a4e9da90b4ad48",
          "Title": "Block Blast",
          "Developer": "QkyGames",
          "Description": "...",
          "Game URL": "https://html5.gamedistribution.com/da854bd614...",
          "Genres": ["Puzzle"],
          "Tags": ["block", "fill", "skill"],
          "Assets": ["https://img.gamedistribution.com/...512x512.jpg"],
          "Instructions": "Mouse or Touch/Drag",
          "Mobile Ready": ["For IOS", "For Android"],
          "Gender": ["Male", "Female"],
          "Width": 405,
          "Height": 720
        }
      ]
    }
  ]
}
```

**Parser (`gamedistribution.parser.ts`)**

1. Parse JSON; reject if `segments` is not an array (400)
2. Iterate `segments[].hits[]`
3. Deduplicate by `Id` (first occurrence across all segments kept)
4. Return flat `{ items: GameDistributionItem[] }`

**Normalization**

- `thumbnailUrl` — priority: `512x512` → `512x384` → any `512x{N}` → `Assets[0]` → null
- `categoryNames` — `Genres[]` + `Gender[]` merged
- `tagNames` — `Tags[]`
- `mobilePlatforms` — `"For IOS"` → `ios`, `"For Android"` → `android`
- `embedUrl` — raw `Game URL` stored as-is (no wrapper)
- `orientation` — inferred from `Width` / `Height`
- `developer` — `Developer` field, trimmed

**Upload flow**

```
multipart/form-data POST /admin/ingest/runs
  provider = "gamedistribution"
  file     = <catalog.json>
        │
        ▼
FileInterceptor (multer memoryStorage, 100 MB limit)
        │
        ▼
parseGameDistributionFile(buffer.toString('utf-8'))
        │
        ▼
IngestService.startRun('gamedistribution', userId, { items })
```

If the file exceeds 100 MB, multer throws `LIMIT_FILE_SIZE` which is caught by `MulterExceptionFilter` and returned as HTTP 413.

---

## 4. Shared services

### `UpsertService`

Determines insert vs update via `SELECT … WHERE provider = ? AND provider_game_id = ?`.

- **Insert path**: generates a unique slug via `SlugService`, inserts the game row, then calls `TaxonomyService.linkGameToTaxonomy()`
- **Update path**: updates all mutable fields, preserves `status`, `slug`, `play_count`, `reviewed_at`, `reviewed_by`, `created_at`, and `company_id`; then calls `TaxonomyService.linkGameToTaxonomy()` to add any new categories/tags

Taxonomy linking is **additive on both paths**: existing links are preserved; only new ones are added. Links are never removed by re-ingest.

### `TaxonomyService`

Upserts categories and tags by slug (creates if absent, returns existing ID if present). Handles `23505` unique-violation races by re-fetching the winning row. Results are cached in process memory (`Map<slug, id>`) for the lifetime of the API process — subsequent ingest runs for the same tags/categories skip the SELECT entirely.

### `RunRecorderService`

All counter updates use the `increment_ingest_counter` Postgres RPC, which performs a single atomic `UPDATE SET col = col + n`. This eliminates the read-modify-write race of the naive SELECT + UPDATE pattern.

### `HttpService`

Shared HTTP client used by GamePix and GameMonetize. Features:
- 30 s default timeout (overridable per provider)
- AbortController covers both header receipt and body download
- Retry on 5xx with delays `[500ms, 1500ms]`; 4xx fails immediately without retry
- Custom error types: `HttpTimeoutError`, `HttpStatusError`, `HttpNetworkError`

---

## 5. HTTP API

All endpoints require `Authorization: Bearer <admin-jwt>`.

### `POST /admin/ingest/runs` — Start a run

**GamePix / GameMonetize** (JSON body)

```http
POST /admin/ingest/runs
Content-Type: application/json

{ "provider": "gamepix" }
```

**GameDistribution** (multipart)

```http
POST /admin/ingest/runs
Content-Type: multipart/form-data

provider=gamedistribution
file=@catalog.json
```

**Response** `202 Accepted`

```json
{ "id": "uuid", "provider": "gamepix", "status": "running" }
```

**Error responses**

| Code | Condition |
|------|-----------|
| 409 `RUN_IN_PROGRESS` | A run for this provider is already active |
| 400 | Missing file (GD), invalid JSON, missing `segments` array |
| 413 | File exceeds 100 MB |

### `GET /admin/ingest/runs` — List runs

Query parameters: `page`, `limit`, `provider`, `status`

### `GET /admin/ingest/runs/:id` — Get a single run

Polls this endpoint to track progress. The run is terminal once `status` is `success`, `partial`, or `failed`.

---

## 6. Admin UI

The ingest UI lives at `/ingest` in the admin app.

### Run history table

- Polls every 10 s (always on, no manual refresh needed)
- Columns: Provider · Status · Progress · Started · Duration · Inserted · Updated · Skipped · Triggered by
- **Progress** column shows a live progress bar: blue while running, green on success/partial, red on failure
- Progress is reported per provider: GamePix tracks `currentPage / lastPage`; GameMonetize tracks `completedCompanies / totalCompanies`; GameDistribution tracks `processedItems / totalItems`
- Skipped count shown in amber when > 0
- Running rows show an animated dot in the status badge and "ongoing" in the duration cell
- Click any row to open the run detail drawer

### Run detail drawer

- Summary: started, finished, duration, triggered by
- Counts: inserted, updated, skipped
- Error section: shown only if `errorMessage` is non-null (displayed in monospace, scrollable)
- Auto-polls every 10 s while `status = 'running'`; stops polling on terminal states

### New ingest run dialog

- **GamePix** and **GameMonetize**: select provider → click Start run
- **GameDistribution**: select provider → file picker appears → choose `.json` catalog
  - Client validates: ≤ 100 MB, `.json` extension
  - Start run is disabled until a valid file is selected
  - 409 / 413 / parse errors shown inline without closing the dialog
  - Escape and overlay click are blocked while a run is submitting

---

## 7. Adding a new provider

1. **Add a token** in `providers/provider.token.ts`:
   ```ts
   export const MYNEWPROVIDER_PROVIDER = Symbol('MYNEWPROVIDER_PROVIDER');
   ```

2. **Create files** under `providers/mynewprovider/`:
   - `mynewprovider.config.ts` — feed URL, timeouts, etc.
   - `mynewprovider.types.ts` — raw feed item type
   - `mynewprovider.provider.ts` — implements `IngestProvider`

3. **Implement `IngestProvider`**:
   ```ts
   @Injectable()
   export class MyNewProvider implements IngestProvider {
     async run(runId: string, _input?: unknown): Promise<void> {
       // fetch → normalise → upsert loop → finishSuccess / finishFailed
     }
   }
   ```
   Follow the batch-flush pattern (every N items, non-fatal flush error). See `gamemonetize.provider.ts` as the reference.

4. **Register in `IngestModule`**:
   ```ts
   { provide: MYNEWPROVIDER_PROVIDER, useClass: MyNewProvider }
   ```

5. **Add to `ProviderName`** in `start-run.dto.ts` and the `CHECK` constraint in the `ingest_runs` table (migration required).

6. **Add to `games.provider` CHECK** in the `games` table if the provider writes game rows.

7. **Update the admin UI** — add the provider to `PROVIDER_OPTIONS` in `NewRunDialog.tsx` and to `PROVIDER_LABEL` / `PROVIDER_CLASS` in `types.ts`.

---

## 8. Deployment notes

### Required migrations (apply in order)

All migrations run automatically via `supabase db push` or `pnpm db:reset`. The ingest-specific ones:

| File | What it does |
|------|-------------|
| `0008_ingest_runs.sql` | Creates `ingest_runs` table |
| `0009_rpc_functions.sql` | Adds `increment_ingest_counter`, `count_games_by_tag_ids`, `count_games_by_category_ids` |
| `0010_schema_improvements.sql` | Adds indexes, `updated_at` on tags/categories, FK RESTRICT on `games_categories` |
| `0011_ingest_runs_drop_trigger.sql` | Drops `trigger` column (manual-only ingestion) |
| `0012_companies.sql` | Adds `companies` table for structured developer/publisher references |
| `0013_ingest_runs_progress.sql` | Adds `progress integer NOT NULL DEFAULT 0` to `ingest_runs` |
| `0014_flush_ingest_counters.sql` | Adds `flush_ingest_counters` RPC (all counters + progress in one call) |
| `0015_merge_functions.sql` | Adds `merge_categories` and `merge_tags` Postgres functions |
| `0012_companies.sql` (updated) | Companies RLS policies + `set_updated_at` hardening — folded in from 0016 |

```bash
supabase db push
```

### Type regeneration

After migrations run, regenerate Supabase types so the API's TypeScript compiler sees the updated schema:

```bash
pnpm supabase gen types typescript --project-id <id> > packages/db/src/types.ts
pnpm --filter @kixu/db build
```

### Environment variables

| Variable | Required for |
|----------|-------------|
| `SUPABASE_URL` | All ingest services |
| `SUPABASE_SERVICE_ROLE_KEY` | All ingest services |

GamePix SID and GameMonetize feed URL are hardcoded in their respective config files — no env vars required.
