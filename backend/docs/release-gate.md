# M7.4 — Backend release gate and handoff

**Executed:** 2026-11-28 · **Environment:** local development (`Windows`, Node
22.14.0, npm 11.4.2, PostgreSQL 18) · **Database:** `Centroid` at localhost:5432

Every command below was run and its real exit code recorded. Nothing is marked
as passed unless it actually ran successfully.

## Gate results

| # | Exact command | Outcome | Exit |
| - | ------------- | ------- | ---- |
| 1 | `npm run lint` | ESLint flat config, no errors | 0 |
| 2 | `npm run typecheck` | `tsc --noEmit`, no errors | 0 |
| 3 | `npm test` | 5 files, **33 tests passed** (Vitest + Supertest) | 0 |
| 4 | `npm run build` | `tsc` + `tsc-alias` completed | 0 |
| 5 | `npx prisma generate` | Client generated (Prisma 7.10.1) | 0 |
| 6 | `npx prisma validate` | Schema valid | 0 |
| 7 | `npx prisma migrate status` | 4 migrations, database schema up to date | 0 |
| 8 | `npm audit --omit=dev` | 0 production vulnerabilities | 0 |

## Unit and integration tests

There is no separate unit-test runner; behavioral unit checks (rate limiter)
live alongside integration tests under Vitest. `npm test` covers all of them.

- Test files: `tests/m4.test.ts`, `tests/m5.test.ts`, `tests/notes.test.ts`,
  `tests/rate-limit.test.ts`, `tests/health.test.ts`.
- Repeated runs: 33/33 passed three consecutive times (~21s, ~21.4s, ~25.8s).
- Verbose run: **0** skipped, todo, failed or FAIL markers.
- No flaky behavior observed. Integration tests use the real development
  database and run with `fileParallelism: false`; they clean up created users.
- Tests refuse to run when `APP_ENV` or `NODE_ENV` is `production`.

## Dependency audit

- `effect` was pinned at 3.20.0 by `@prisma/config` (Prisma 7.10.1) and carried
  a high-severity ReDoS advisory (GHSA-7589-6fvf-x4pw). Added an npm override to
  **3.22.5** and re-ran the entire gate above — all checks still pass, and
  production audit is now clean. Downgrading to Prisma 6 was **not** used
  (breaking and incompatible with the chosen stack).
- Dev-only: 2 moderate advisories from `nodemon → minimatch`
  (GHSA-g3hv-75wg-m249). No patched 10.x release exists; fixing requires a
  breaking major bump of a local file watcher. Accepted as dev-only and not
  shipped to clients.

## Not verifiable from this repository

- Staging deployment and its API availability (`M7` calls for a working staging
  API; no staging environment is configured here).
- Multi-instance rate limiting: the limiter is in-process and must move to a
  shared store (e.g. Redis) before horizontal scaling.

## Frontend handoff summary

**Base URL:** `http://localhost:5000` (dev) · **Prefix:** `/api` ·
**Contract:** [`API.md`](../API.md), frozen inventory in
[`docs/api-freeze.md`](api-freeze.md), Notes spec in
[`docs/notes-spec.md`](notes-spec.md).

### Transport and auth

- Session cookie (HTTP-only) is the credential; configure the API client with
  `credentials: "include"`.
- CORS allows only `FRONTEND_URL` origins with credentials. Browser clients must
  send `Origin` on state-changing Better Auth calls; untrusted origins get
  `403 INVALID_ORIGIN`.
- Do **not** store the token from Better Auth's own JSON in `localStorage`.
- Application DTOs return numeric `id`; Better Auth's own endpoints return
  string IDs. Parse accordingly.
- Auth endpoints are rate limited (sign-in 10/15min, sign-up 60/hour per IP) and
  return `429 RATE_LIMITED` with `Retry-After`.

### Standard shapes

Success envelope: `{ status, message, timestamp, data, errorCode, meta }`.
Error envelope uses the same fields with a stable `errorCode` (see `API.md`).
Paginated data: `{ items: [...], pagination: { page, pageSize, total, totalPages, hasNextPage, hasPreviousPage } }`,
with `page`/`pageSize` (1–100, defaults 1/20).

### Non-secret sample payloads

`GET /api/me` → `data`:

```json
{ "id": 1, "name": "Jane Doe", "email": "jane@example.com", "emailVerified": false, "image": null, "createdAt": "2026-11-28T02:00:00.000Z", "updatedAt": "2026-11-28T02:00:00.000Z" }
```

`GET /api/applications/notes` → `data`:

```json
{ "key": "notes", "label": "Notes", "description": "Capture and organise personal notes.", "route": "/workspace/notes", "iconKey": "notebook", "status": "available", "displayOrder": 10 }
```

`GET /api/notes?page=1&pageSize=20` → `data`:

```json
{ "items": [{ "id": 12, "title": "Meeting notes", "content": "Discussed the roadmap.", "archived": false, "createdAt": "2026-11-28T02:00:00.000Z", "updatedAt": "2026-11-28T02:00:00.000Z" }], "pagination": { "page": 1, "pageSize": 20, "total": 1, "totalPages": 1, "hasNextPage": false, "hasPreviousPage": false } }
```

### Feature availability for the UI

Only `notes` is `available`; all other registry entries are `coming_soon` and
must render the "Feature coming soon" state — never a broken link or a claim of
working functionality.

### Open security items (approved before further work)

F-02 custom-route origin checks, F-03 URL/query logging, F-05 production log
gating, F-06 explicit cookie attributes and F-10 verbose health mode remain
open in [`docs/security-review.md`](security-review.md). They are documented,
not silently fixed.
