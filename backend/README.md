# Centroid API

Backend for **Centroid**, a single unified workspace. One identity system, one
API and one PostgreSQL database serve every built-in feature area.

This service follows the Centroid blueprint: a modular monolith built
backend-first. Authentication is email/password only for now — Google OAuth,
OTP/magic links and password reset are intentionally not implemented yet.

## Stack

- Node.js + TypeScript + Express 5
- PostgreSQL + Prisma 7 (driver adapter: `@prisma/adapter-pg`)
- Better Auth (email/password, database-backed sessions)
- Zod for request validation
- Docker is **not** required; any local or managed PostgreSQL works

## Project structure

```
.
├─ prisma/
│  ├─ schema.prisma            # PostgreSQL schema (all platform tables)
│  ├─ migrations/              # Migration history
│  └─ seed.ts                  # Seeds the developer feature registry
├─ src/
│  ├─ core/
│  │  ├─ config/               # Prisma client, Better Auth, logger
│  │  ├─ context/              # AsyncLocalStorage request context
│  │  ├─ app.ts                # Express app factory
│  │  └─ router.ts             # Global router registration
│  ├─ generated/               # Prisma client output (git-ignored)
│  ├─ modules/                 # Feature modules
│  │  ├─ Applications/         # Read-only developer feature registry
│  │  ├─ Auth/                 # Current-user endpoint
│  │  ├─ Health/               # Liveness endpoint
│  │  ├─ Notes/                # First feature API (owner-scoped CRUD)
│  │  ├─ Profile/              # Read/update own profile
│  │  ├─ Sessions/             # List/revoke own sessions
│  │  └─ Settings/             # Appearance preferences
│  ├─ shared/
│  │  ├─ middleware/           # Auth, errors, timing
│  │  ├─ pagination/           # Shared pagination schemas + helpers
│  │  └─ types/                # Cross-module DTO types
│  ├─ utils/
│  │  ├─ handlers/             # Response and error handlers
│  │  └─ helpers/              # Validation helper
│  └─ server.ts                # Application entry point
├─ tests/                      # Vitest + Supertest integration tests
├─ docs/
│  ├─ security-review.md       # M7.1 read-only findings
│  ├─ api-freeze.md            # M7.3 frozen contract inventory
│  ├─ release-gate.md          # M7.4 results + frontend handoff
│  └─ notes-spec.md            # First feature specification
├─ API.md                      # Full endpoint contract
├─ eslint.config.mjs
├─ .env.example
├─ package.json
├─ prisma.config.ts
└─ tsconfig.json
```

Path aliases (`tsconfig.json`):

| Alias        | Maps to         |
| ------------ | --------------- |
| `@core/*`    | `src/core/*`    |
| `@modules/*` | `src/modules/*` |
| `@shared/*`  | `src/shared/*`  |
| `@utils/*`   | `src/utils/*`   |

## Getting started

1. Create a PostgreSQL database, for example `Centroid`.
2. Copy `.env.example` to `.env` and set `DATABASE_URL`.
3. Generate a Better Auth secret:

   ```bash
   openssl rand -hex 32
   ```

   Put it in `BETTER_AUTH_SECRET`.
4. Install, generate the client and apply migrations:

   ```bash
   npm install
   npm run prisma:generate
   npm run prisma:migrate
   npm run prisma:seed
   npm run dev
   ```

The API listens on `http://localhost:5000` by default.

## Environment variables

| Variable                | Purpose                                                       |
| ----------------------- | ------------------------------------------------------------- |
| `APP_ENV`               | `local`, `staging` or `production` (set `production` on Render) |
| `HOST` / `PORT`         | Bind address and port (`0.0.0.0` and Render's `PORT`)          |
| `APP_URL`               | Public URL of this API                                        |
| `DATABASE_URL`          | PostgreSQL connection string (Prisma + runtime)               |
| `DIRECT_URL`            | Optional direct URL used only by `prisma migrate`             |
| `DATABASE_SSL`          | `true`/`false` when the provider rejects `sslmode` in the URL |
| `BETTER_AUTH_SECRET`    | Signing secret for Better Auth (required, 32+ chars)          |
| `BETTER_AUTH_URL`       | Public base URL Better Auth uses for callbacks/cookies        |
| `FRONTEND_URL`          | Comma-separated allowed origins for CORS                      |
| `SAFEKEY_ENCRYPTION_KEY`| 64 hex chars; required for Safekey (and in production)        |
| `TRUST_PROXY`           | Proxy hops in front of the API (defaults to `1` in production) |
| `PROXY_SHARED_SECRET`   | 32+ chars; shared with the Vercel proxy (per-device limits) |
| `AUTH_COOKIE_SAME_SITE` | `none` (default in production), `lax` or `strict`             |

Never commit `.env`. Only placeholder values belong in `.env.example`.

## Deploying to Render

The API is a standard Node web service — Docker is **not** required.

1. Create a Render PostgreSQL instance and a Web Service whose root directory is
   `backend/`.
2. Build command: `npm ci --include=dev && npm run build`
   Start command: `npm start`
   Node version: 22 (`.nvmrc` and `engines` pin it).

   `--include=dev` matters when Render builds with `NODE_ENV=production`:
   `typescript` and `tsc-alias` are build-time devDependencies. The Prisma CLI
   is a runtime dependency, so `npm start` always has it.
3. Set these environment variables on the web service:

   | Variable                | Value                                                                 |
   | ----------------------- | --------------------------------------------------------------------- |
   | `APP_ENV`               | `production`                                                          |
   | `NODE_ENV`              | `production`                                                          |
   | `DATABASE_URL`          | PostgreSQL URL. Production uses Neon's **pooled** URL (host contains `-pooler`). **Never `localhost`.** Keep `?sslmode=require`. |
   | `BETTER_AUTH_URL`       | `https://<service>.onrender.com`                                      |
   | `FRONTEND_URL`          | `https://<app>.vercel.app` (no trailing slash)                        |
   | `BETTER_AUTH_SECRET`    | `openssl rand -hex 32`                                                |
   | `PROXY_SHARED_SECRET`   | `openssl rand -hex 32`; the **same** value in Vercel                  |
   | `SAFEKEY_ENCRYPTION_KEY`| `openssl rand -hex 32` (exactly 64 hex characters)                    |
   | `DIRECT_URL`            | Required with a pooled provider such as Neon: the direct (non-pooler) URL, used only by `prisma migrate deploy`. |
   | `KEEP_WARM_ENABLED`     | Optional; defaults to `true` in production. Set `false` to disable.   |
   | `KEEP_WARM_TIMEZONE`    | Optional; IANA zone for the window, default `Asia/Kolkata` (or `TZ`). |
   | `KEEP_WARM_START_HOUR`  | Optional; default `8` (08:00).                                        |
   | `KEEP_WARM_END_HOUR`    | Optional; default `23` (stops at 23:00).                              |
   | `KEEP_WARM_INTERVAL_MINUTES` | Optional; default `10`, clamped to 5–14.                         |
   | `KEEP_WARM_URL`         | Optional; public base URL to ping, default `BETTER_AUTH_URL`.         |

   Leave `PORT` unset — Render injects it. The server always binds `0.0.0.0`
   in production.

`npm start` runs `prisma migrate deploy` via `prestart`, then boots the API and
self-seeds the application registry, so a fresh database needs no manual step.

Probes: `GET /api/health` (liveness) and `GET /api/ready` (database round-trip).

### Latency and the free tier

Two costs dominate perceived sign-in speed, and neither is solved by a cache:

1. **Password hashing is intentionally CPU-bound.** Better Auth hashes with
   scrypt (`N=16384, r=16, p=1`), which measures ~330ms on a normal laptop and
   takes longer on a throttled 0.1-CPU free instance. A shared cache cannot
   remove that work, and caching verification results would weaken security.
2. **Cold starts and network round trips.** A sleeping free instance adds tens
   of seconds to the first request, and each extra API call adds a full trip.

The frontend sends a best-effort `GET /api/health` as soon as a public or auth
page mounts, so a sleeping instance starts waking while the visitor reads or
types.

### Keeping the free instance awake

Render sleeps a free web service after 15 idle minutes. The API includes a
heartbeat that calls its own public `/api/health` every 10 minutes between
08:00 and 23:00 (`KEEP_WARM_*` above). Because it is an inbound request to the
public URL, Render treats it as traffic and keeps the instance awake.

A single daily GitHub Actions run (`.github/workflows/wake-api.yml`) wakes the
service at the start of the window. That is deliberately a **daily** cron, not a
5-minute cron: a private repository is billed at least one minute per run, so
90 runs/day would use about 2,700 of the 2,000 free Actions minutes each month.
The heartbeat costs no GitHub minutes.

The resulting usage is roughly 15 hours/day × 30 days ≈ **450 Render instance
hours/month**, below the 750-hour free allowance. The heartbeat is disabled in
local development and tests unless `KEEP_WARM_ENABLED=true` is set explicitly.

`GET /api/health` includes a `keep_warm` block (`enabled`, `timezone`,
`window`, `interval_minutes`, `last_ping_at`, `last_status`, `last_error`) so
you can confirm the loop is running without opening the Render logs.

For the biggest remaining improvement to sign-in speed, run the API on a paid
instance (more CPU) in a region close to users; keep PostgreSQL in the same
region.

The authenticated shell reads `/api/me/bootstrap` once per load instead of
calling `/api/me` and `/api/settings/appearance` separately.

Production configuration is validated at boot. The process exits with a clear
message when `DATABASE_URL` points at a loopback host, when `FRONTEND_URL`/
`BETTER_AUTH_URL` are missing or not `https://`, or when secrets are too short —
instead of failing later with `ECONNREFUSED` or broken cookies.
`PROXY_SHARED_SECRET` is the exception: a missing or short value only logs a
warning, because direct and Cloudflare-forwarded requests still resolve an
address.

## Authentication

Better Auth owns every authentication endpoint under `/api/auth/*`:

| Method | Path                       | Purpose                    |
| ------ | -------------------------- | -------------------------- |
| POST   | `/api/auth/sign-up/email`  | Register with email/password |
| POST   | `/api/auth/sign-in/email`  | Sign in                    |
| POST   | `/api/auth/sign-out`       | Revoke the current session |
| GET    | `/api/auth/get-session`    | Current session payload    |
| GET    | `/api/auth/ok`             | Health probe for auth      |

Notes:

- Sessions are stored in PostgreSQL and delivered as HTTP-only cookies.
- Browser clients must send an `Origin` header on state-changing requests;
  untrusted origins are rejected with `403 INVALID_ORIGIN`.
- `FRONTEND_URL` controls the CORS allowlist. Credentials are enabled.
- The sign-up/sign-in JSON responses include a token for non-browser clients.
  Browser clients should rely on the session cookie and never store that token
  in `localStorage`.
- Better Auth returns IDs as strings in its own responses. The application DTO
  in `GET /api/me` returns a numeric `id`.
- Sign-in is limited to 10 attempts and sign-up to 60 registrations per hour per
  IP; exceeding it returns `429 RATE_LIMITED` with `Retry-After`. The limiter is
  in-process and needs a shared store before horizontal scaling.
- The client IP is resolved once, before Better Auth, in this order:
  `CF-Connecting-IP` (Render's Cloudflare edge), the Vercel proxy's
  `x-centroid-client-ip` when accompanied by the matching
  `PROXY_SHARED_SECRET`, `X-Real-IP`, then the rightmost `X-Forwarded-For` hop.
  The resolved value is the only one Better Auth uses for rate limiting and
  session tracking, so browser-supplied headers cannot spoof it.

### Not implemented yet

- Google OAuth
- OTP or magic-link authentication
- Forgot/reset password
- Email verification delivery
- Profile image or document uploads

## Routes

| Method | Path                          | Auth | Purpose                              |
| ------ | ----------------------------- | ---- | ------------------------------------ |
| GET    | `/api`                        | No   | Welcome message                      |
| GET    | `/api/time`                   | No   | Server time                          |
| GET    | `/api/health`                 | No   | Liveness check                       |
| GET    | `/api/ready`                  | No   | Readiness check (database)           |
| GET    | `/api/me`                     | Yes  | Current user (safe DTO)              |
| GET    | `/api/me/bootstrap`           | Yes  | Current user + theme in one request  |
| GET    | `/api/profile`                | Yes  | Read own profile                     |
| PATCH  | `/api/profile`                | Yes  | Update own `name` and/or `image`     |
| GET    | `/api/settings/appearance`    | Yes  | Read theme preference                |
| PATCH  | `/api/settings/appearance`    | Yes  | Update theme preference              |
| GET    | `/api/sessions`               | Yes  | List own sessions (paginated)        |
| DELETE | `/api/sessions/:sessionId`    | Yes  | Revoke one of own sessions           |
| GET    | `/api/applications`           | Yes  | List built-in features (paginated)   |
| GET    | `/api/applications/:key`      | Yes  | Read one built-in feature            |
| GET    | `/api/notes`                  | Yes  | List own notes (paginated/filtered)  |
| POST   | `/api/notes`                  | Yes  | Create a note                        |
| GET    | `/api/notes/:noteId`          | Yes  | Read one own note                    |
| PATCH  | `/api/notes/:noteId`          | Yes  | Update one own note                  |
| DELETE | `/api/notes/:noteId`          | Yes  | Delete one own note                  |
| ALL    | `/api/auth/*`                 | —    | Better Auth endpoints                |

All authenticated routes require a valid session cookie and return only safe
fields. The acting user is always taken from the session — never from the
request body — so users cannot read or modify another user's data.

See [API.md](API.md) for the full contract (envelope, errors, request/response
examples and pagination).

## Profile, appearance and sessions

### Profile

`GET /api/profile` returns the current user's safe profile fields. `PATCH`
accepts an allow-listed body; every other field is rejected:

```json
{ "name": "Jane Doe", "image": "https://example.com/avatar.png" }
```

- `name` — optional, trimmed, 1–100 characters.
- `image` — optional, must be a valid URL (max 2048 chars) or `null` to clear.
  This is a reference URL only; there is **no upload endpoint**.
- At least one field is required; unknown fields return `400`.

The response includes `image` as `string | null`, matching the optional
`User.image` column.

### Appearance settings

`GET /api/settings/appearance` returns `{ "theme": "system" }` by default.
`PATCH` accepts exactly one field:

```json
{ "theme": "dark" }
```

Allowed values are `light`, `dark` and `system` (backed by the `Theme` enum).
Preferences are stored per user in `UserSettings` and created on first update.

### Sessions

`GET /api/sessions` lists the current user's sessions, newest first and
paginated. Each entry has `id`, `createdAt`, `updatedAt`, `expiresAt`,
`ipAddress`, `userAgent` and `current`. The raw session token is **never**
returned.

`DELETE /api/sessions/:sessionId` revokes one session. IDs are validated as
positive integers, and a session belonging to another user resolves to
`404 SESSION_NOT_FOUND` rather than being revoked.

Sessions last **30 days from sign-in**. Activity does not extend them
(`updateAge` equals `expiresIn` in `auth.ts`), so every user signs in again
after 30 days; `expiresAt` in the list shows the exact deadline.

## Application registry (built-in features)

The registry is a developer-maintained list of built-in Centroid feature areas —
not a user project-creation system. It exposes only two read-only endpoints:
`GET /api/applications` and `GET /api/applications/:key`. There are deliberately
no `POST`, `PATCH`, `PUT` or `DELETE` routes.

Each entry has a stable `key`, `label`, `description`, `route`, `iconKey`,
`status` and `displayOrder`. `status` is `available`, `coming_soon` or
`disabled`; disabled entries are hidden from the list and return
`404 APPLICATION_NOT_FOUND` on detail. Unknown keys return the same 404.

The source of truth is `src/modules/Applications/registry.ts`. After editing it,
run `npm run prisma:seed` to sync the database. Entries stay `coming_soon` until
their backend ships; `notes` is now `available`. Unimplemented areas must never
be presented as functional.

## Notes (first feature API)

Notes is the first implemented feature area. It is an internal Centroid page
(`/workspace/notes` in the future frontend), not a separate website, and there
is no user-created project concept. The full specification is in
[docs/notes-spec.md](docs/notes-spec.md).

- `GET /api/notes` — paginated list with `status` (default `active`) and
  case-insensitive `search` filters; stable `createdAt`/`id` descending order.
- `POST /api/notes` — `{ title, content? }`.
- `GET /api/notes/:noteId`, `PATCH /api/notes/:noteId`,
  `DELETE /api/notes/:noteId` — owner-scoped operations; deletion archives.
- `title` is trimmed (1–200 chars), `content` is optional (max 20,000 chars).
  Creating sets `status: active`; deleting sets `archived`. Unknown fields and
  client-supplied `userId` are rejected.
- Every query is scoped to the session user; another user's note returns
  `404 NOTE_NOT_FOUND`. The DTO never includes `userId`.

## Pagination and response conventions

Paginated lists (`/api/sessions`, `/api/applications`, `/api/notes`) return:

```json
{
  "items": [],
  "pagination": {
    "page": 1,
    "pageSize": 20,
    "total": 0,
    "totalPages": 0,
    "hasNextPage": false,
    "hasPreviousPage": false
  }
}
```

`page` defaults to `1` and `pageSize` to `20` (max `100`). Query schemas are
strict, so unknown parameters return `400 VALIDATION_ERROR`. The shared schema
and helpers live in `src/shared/pagination/`.

## Account deletion and data retention

Account deletion is a policy decision, not an implemented endpoint yet. When it
is added, it must:

- Delete the `User` row and let the existing `onDelete: Cascade` relations remove
  that user's `Session`, `Account`, `UserSettings` and `Note` rows.
- Revoke all active sessions immediately.
- Avoid retaining personal data (name, email, image URL, IP/user-agent) beyond
  what is required for legal or security obligations.

Until then, no endpoint hard-deletes users. Test data created by the suite is
removed by cascade after each run.

## Database conventions

- PostgreSQL is the only database.
- Primary keys are integer auto-increment (`SERIAL`); no UUIDs.
- Table names match Prisma model names exactly (no `@@map`).
- Every schema change goes through a migration in `prisma/migrations`.
- Use a single Prisma client instance from `@core/config/prisma`.
- Map records to explicit response DTOs instead of returning them blindly.

The current schema contains the Better Auth core tables (`User`, `Session`,
`Account`, `Verification`), `UserSettings` for per-user preferences
(`theme`, `locale`), `Application` for the developer feature registry and `Note`
for the first feature area. The `Theme` enum restricts themes to `light`, `dark`
and `system`; the `ApplicationStatus` enum restricts registry statuses to
`available`, `coming_soon` and `disabled`. Notes are owned through a cascading
FK and indexed by owner/date and owner/archive state. Further feature modules
add their own tables in later increments.

## Changing the database schema

`prisma generate` only regenerates the typed client — it does **not** change the
database. Schema changes reach production through two automatic steps that are
already wired in:

1. **Build** — `npm run build` runs `prisma generate` before `tsc`, so the
   client always matches `prisma/schema.prisma`.
2. **Start** — `npm start` runs `prestart` → `prisma migrate deploy`, which
   applies every committed migration, then the server self-seeds the
   application registry.

So after editing `prisma/schema.prisma`:

```bash
# 1. Create and apply a migration locally (also regenerates the client)
npx prisma migrate dev --name add_feature_x

# 2. Commit the schema AND the new migration folder
git add prisma/schema.prisma prisma/migrations
git commit -m "add feature x schema"
git push
```

The push triggers this on Render:

```text
npm ci --include=dev && npm run build   # prisma generate + tsc
npm start                               # prisma migrate deploy + server
```

`prisma generate` itself needs no database connection; only `migrate deploy`
does. Do **not** run `prisma migrate dev` or `prisma db push` against
production — `migrate dev` is for local development, and production must only
apply committed migrations.

Notes:

- A schema edit without a committed migration is invisible in production.
  `migrate deploy` has nothing to apply.
- Changing only `src/modules/Applications/registry.ts` needs no migration: the
  server upserts the code-defined list and removes stale keys at boot.
- With a pooled runtime connection, set `DIRECT_URL` to the direct URL;
  `prisma.config.ts` uses it for migrations and falls back to `DATABASE_URL`.
- The Render build command must include `npm run build`. A bare `npm install`
  would serve the previous `dist/` and skip generation.

### Moving production data to another provider

`pg_dump` and `pg_restore` must be at least as new as the source server
(a PostgreSQL 18 server needs the version 18 client tools). Copy schema and
rows in one shot while the old database is still live:

```bash
# 1. Dump the old database (custom format keeps the restore reliable)
pg_dump "$OLD_DATABASE_URL" --format=custom --file=centroid_backup.dump

# 2. Restore into the new, empty database (use the direct, non-pooled URL)
pg_restore --no-owner --no-acl \
  --dbname="$NEW_DIRECT_DATABASE_URL" centroid_backup.dump

# 3. Verify the tables and row counts
psql "$NEW_DIRECT_DATABASE_URL" -c '\dt'
```

Restoring `_prisma_migrations` matters: `prisma migrate deploy` then sees every
migration as already applied and will not try to re-run it. After the restore,
set `DATABASE_URL` (pooled) and `DIRECT_URL` (direct) on the web service and
redeploy; the running API picks up the new database with no code change.

## Module conventions

Every feature module uses the same four-layer layout:

```
<ModuleName>/
├─ controllers/   # Parse request -> call service -> send response
├─ routes/        # Express Router, wire middleware + controllers
├─ services/      # Business logic and Prisma queries
└─ validators/    # Zod schemas for request payloads (when there is input)
```

Register a module router in `src/core/router.ts`:

```ts
router.use("/your-feature", YourFeatureRouter);
```

See `src/modules/README.md` for details. `Health` is a minimal reference;
`Auth` shows a session-protected read. `Profile`, `Settings` and `Sessions`
show validated writes, per-user upserts and ownership-scoped deletion.
`Applications` shows a read-only registry with no mutation routes. `Notes` is
the full feature reference: strict validation, transactional writes, filtered
pagination and ownership enforced in the service layer.

## Tests

Integration tests use Vitest + Supertest against a real PostgreSQL database
(the same `DATABASE_URL` as development). They refuse to run when `APP_ENV` or
`NODE_ENV` is `production`, and they clean up the users they create.

```bash
npm test
```

Coverage includes the auth guard on every protected route, profile
read/update/validation and user isolation, appearance defaults and persistence,
session listing/revocation and pagination with cross-user isolation, the
registry's read-only behavior, and full Notes and Ideas CRUD with validation,
filters, pagination, board moves and cross-user isolation.

## Scripts

| Script                    | Purpose                                  |
| ------------------------- | ---------------------------------------- |
| `npm run dev`             | Start with nodemon + tsx                 |
| `npm run build`           | Generate Prisma client, compile TS, rewrite aliases |
| `npm start`               | Apply pending migrations, then run the compiled build |
| `npm run db:deploy`       | Apply pending migrations only            |
| `npm run typecheck`       | `tsc --noEmit`                           |
| `npm run lint`            | ESLint over source, tests and configs    |
| `npm test`                | Run the integration test suite (Vitest)  |
| `npm run test:watch`      | Run tests in watch mode                  |
| `npm run prisma:generate` | Generate the Prisma client               |
| `npm run prisma:migrate`  | Create and apply a development migration |
| `npm run prisma:seed`     | Sync the developer feature registry      |
| `npm run prisma:studio`   | Open Prisma Studio                       |

## Security notes

- No secrets are committed; `.env` is git-ignored.
- CORS uses an explicit allowlist with credentials, never a wildcard.
- Better Auth enforces origin checks on state-changing requests.
- Errors return a stable JSON envelope without stack traces in production.
- Do not add uploads, custom crypto or custom OAuth flows without a reviewed
  design.
- Auth endpoints are rate limited; a high-severity advisory in Prisma's pinned
  `effect` dependency was patched with an npm override to `3.22.5`.

## Hardening and API freeze (M7)

- [`docs/security-review.md`](docs/security-review.md) — read-only prioritized
  findings. F-01 (missing auth rate limits) was fixed in M7.2; F-02, F-03, F-05,
  F-06 and F-10 remain open pending approval.
- [`docs/api-freeze.md`](docs/api-freeze.md) — frozen route inventory, contract
  checklist and known gaps.
- [`docs/release-gate.md`](docs/release-gate.md) — exact gate commands, real
  outcomes (lint, typecheck, 33 tests, build, Prisma validate/migrate status,
  production audit) and the frontend handoff.

## M12 QA and release support

- `scripts/e2e-cleanup.ts` removes only `e2e_*@example.com` dummy accounts and
  is invoked by the frontend Playwright setup/teardown. It refuses to run when
  `NODE_ENV=production`.
- Account lifecycle is stored on `User.status` (`active`, `inactive`,
  `archive`, `failure`). Better Auth hooks and the error middleware maintain it;
  `DELETE /api/me` archives the account and revokes its sessions.
- M12 regression: 39/39 backend tests, lint, typecheck, build and
  `npm audit --omit=dev --audit-level=high` (0 high/critical) all pass.
- Ideas live in the Notes area; `PATCH /api/ideas/:ideaId/move` changes
  `boardStatus` and appends to the target column when no `position` is given.
  Notes, ideas, vaults and entries use the `ContentStatus` lifecycle: creation
  sets `active`, deletion sets `archived`, and the UI labels deleted rows
  Deleted. There is no separate archive/restore endpoint.
- Safekey is ported into Centroid at `/api/safekey` with AES-256-GCM secrets,
  custom columns, templates, entries and cross-vault search. Set
  `SAFEKEY_ENCRYPTION_KEY` to 64 hex characters before running the app.
- Expense Tracker is mounted at `/api/expense-tracker` with income and expense
  ledgers, overview/report aggregations and a generated PDF statement. Its rows
  use the same `ContentStatus` lifecycle: delete → `archived` → shown as
  Deleted in the UI. The registry contains `notes`, `safekey` and `expenses`;
  run `npm run prisma:seed` after changing the registry.
- Browser-level data-isolation and validation checks live in the frontend
  `e2e/` suite and exercise this API on its own port (5100).
- Read-only release review and runbooks:
  [`../docs/production-readiness.md`](../docs/production-readiness.md) and
  [`../docs/operations-and-recovery.md`](../docs/operations-and-recovery.md).
  No deployment was performed.
