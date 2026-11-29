# M7.3 — Backend API contract freeze

**Frozen:** 2026-11-28 · **Base path:** `/api` (scaffold prefix retained; `/api/v1`
was not adopted) · **Contract source of truth:** [`API.md`](../API.md)

This freeze records the contract as implemented and tested. No frontend work is
started by this task.

## Route inventory

| Method | Path                         | Auth | Request                             | Success data                      | Errors |
| ------ | ---------------------------- | ---- | ----------------------------------- | --------------------------------- | ------ |
| GET    | `/api`                       | No   | —                                   | message                           | —      |
| GET    | `/api/time`                  | No   | —                                   | `{ time }`                        | —      |
| GET    | `/api/health`                | No   | optional `verbose`                  | status object                     | —      |
| GET    | `/api/ready`                 | No   | —                                   | `{ ready: true }`                 | 503 `NOT_READY` |
| ALL    | `/api/auth/*`                | varies | Better Auth owns the contract     | Better Auth JSON                  | Better Auth codes, 403 `INVALID_ORIGIN`, 429 `RATE_LIMITED` |
| GET    | `/api/me`                    | Yes  | —                                   | safe user DTO (numeric `id`)      | 401 |
| GET    | `/api/profile`               | Yes  | —                                   | profile DTO incl. `image`         | 401 |
| PATCH  | `/api/profile`               | Yes  | `{ name?, image? }`                 | profile DTO                       | 400, 401 |
| GET    | `/api/settings/appearance`   | Yes  | —                                   | `{ theme }`                       | 401 |
| PATCH  | `/api/settings/appearance`   | Yes  | `{ theme }`                         | `{ theme }`                       | 400, 401 |
| GET    | `/api/sessions`              | Yes  | pagination query                    | `PaginatedData<SessionDTO>`       | 400, 401 |
| DELETE | `/api/sessions/:sessionId`   | Yes  | positive-int param                  | `null`                            | 400, 401, 404 |
| GET    | `/api/applications`          | Yes  | pagination query                    | `PaginatedData<ApplicationDTO>`   | 400, 401 |
| GET    | `/api/applications/:key`     | Yes  | lowercase slug param                | `ApplicationDTO`                  | 400, 401, 404 |
| GET    | `/api/notes`                 | Yes  | pagination + `archived` + `search`  | `PaginatedData<NoteDTO>`          | 400, 401 |
| POST   | `/api/notes`                 | Yes  | `{ title, content?, archived? }`    | `NoteDTO`                         | 400, 401 |
| GET    | `/api/notes/:noteId`         | Yes  | positive-int param                  | `NoteDTO`                         | 400, 401, 404 |
| PATCH  | `/api/notes/:noteId`         | Yes  | `{ title?, content?, archived? }`   | `NoteDTO`                         | 400, 401, 404 |
| DELETE | `/api/notes/:noteId`         | Yes  | positive-int param                  | `null`                            | 400, 401, 404 |

## Contract checklist

- [x] Method, path, authentication and permission documented for every route.
- [x] Body, path and query parameters have Zod schemas (strict objects).
- [x] Success and error responses documented in `API.md`.
- [x] Pagination is consistent across `/api/sessions`, `/api/applications` and
      `/api/notes` (`items` + `pagination`, `page`/`pageSize` 1–100).
- [x] Ownership checks live in the service/data-access path (Notes, Sessions).
- [x] Sensitive fields excluded from DTOs (`token`, `userId`, DB internals).
- [x] Tests cover success, invalid input, unauthenticated access and cross-user
      access for owner-scoped resources.
- [x] Registry is read-only; no mutation routes are exposed.
- [x] Auth endpoints are rate limited; malformed JSON returns a stable 400.

## Known gaps (not implemented, not advertised as functional)

- Google OAuth, OTP/magic link, forgot/reset password, email verification
  delivery and account deletion (`DELETE /api/v1/account`).
- Image/document upload — future task; `User.image` is an optional URL only.
- `GET /api/ready` now exists, but staging deployment verification is
  environment-dependent and cannot be asserted from this repository.
- Only the Notes feature API is implemented; other registry entries remain
  `coming_soon`.
- The in-process rate limiter must be replaced with a shared store before
  running multiple backend instances.
- `/api/v1` prefix from the blueprint was not adopted; the scaffold `/api`
  prefix is the frozen contract.

## Inconsistencies reviewed

- Better Auth's own JSON returns IDs as strings; application DTOs return
  numeric IDs. This is intentional, documented and covered by tests — no
  breaking inconsistency remains.
- `POST`, `PUT`, `PATCH` and `DELETE` on `/api/applications` return plain `404`
  (Express default) rather than the JSON envelope. This is deliberate: the
  registry must not expose mutation operations.

The contract and the tests describe the same implementation as of this freeze.
