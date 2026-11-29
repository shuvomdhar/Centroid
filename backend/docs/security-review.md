# M7.1 — Read-only backend security review

Scope: current backend source only. **No code was modified during this review.**
Reviewed: authentication/session config, CORS & CSRF assumptions, route
authorization, validation, error handling, logging, secret handling, rate
limits and data ownership.

## Prioritized findings

| ID | Severity | Finding | Evidence | Suggested remediation | Status |
| -- | -------- | ------- | -------- | --------------------- | ------ |
| F-01 | **High** | No rate limiting on authentication endpoints. `POST /api/auth/sign-in/email` and `sign-up/email` are unthrottled, allowing brute force / credential stuffing and registration abuse. | `src/core/app.ts` (auth mounted with no limiter); `src/core/config/auth.ts` (no rate-limit config). | IP-scoped limiter mounted before the Better Auth handler; `429` + `Retry-After` + `RATE_LIMITED`; exempt test runs. | **Fixed in M7.2** — `src/shared/middleware/rateLimit.middleware.ts`, wired in `src/core/app.ts`, regression tests in `tests/rate-limit.test.ts` |
| F-02 | **High** | Origin/CSRF checks only cover `/api/auth/*`. Custom state-changing routes (`/api/profile`, `/api/settings/appearance`, `/api/sessions/:id`, `/api/notes*`) rely on CORS and cookie SameSite only. | `src/core/app.ts`; module `routes/*.route.ts`. | Shared origin-check middleware for unsafe methods on non-auth routes; reject explicitly disallowed `Origin` with `403`. | Deferred — needs approval |
| F-03 | Medium | Access logs record full `req.originalUrl`, including query strings such as `?search=<user text>`. | `src/utils/handlers/response.handlers.ts:63`; `src/shared/middleware/timing.middleware.ts:90`. | Log pathname only, or redact query values before logging. | Deferred |
| F-04 | Medium | Blueprint catalogue lists `GET /api/ready` but only `/api/health` exists. | `src/core/router.ts`; `src/modules/Health/`. | Add a minimal DB-backed readiness probe that returns no internal details and `503` when dependencies fail. | Addressed in M7.3 (contract completeness) |
| F-05 | Medium | Production error logging checks only `APP_ENV`; if it is unset while `NODE_ENV=production`, full error objects may be logged. | `src/shared/middleware/error.middleware.ts`. | Check both `APP_ENV` and `NODE_ENV` before logging internals. | Deferred — needs approval |
| F-06 | Low | Session cookie attributes are left at library defaults and not documented. | `src/core/config/auth.ts:47-54`. | Verify/pin `httpOnly`, `sameSite=lax` and `secure` in production; document cookie behavior for the frontend handoff. | Deferred |
| F-07 | Low | No lint step exists, so the release gate cannot report a real lint result. | `package.json` (no `lint` script); ESLint not installed. | Add ESLint flat config + `npm run lint`, then run it in the gate. | Addressed in M7.4 (tooling) |
| F-08 | Info | Prisma adapter is cast with `as any` because the generated client is emitted to `src/generated`. | `src/core/config/auth.ts:35-39`. | Keep the documented cast until adapter types align; not exploitable. | Accepted |
| F-09 | Info | Better Auth returns string IDs in its own JSON while app DTOs use numbers. | `src/modules/Auth/services/auth.service.ts`, `API.md`. | Already documented; stable contract. | Accepted |
| F-10 | Low | `GET /api/health?verbose=true` exposes env, Node version and memory usage. Blueprint says health must not expose internal details. | `src/modules/Health/services/health.service.ts`; `validators/health.validator.ts`. | Remove the verbose mode or gate it to local environments only. | Deferred — needs approval |

## Controls verified as working

- Email/password auth and database-backed sessions are delegated to Better Auth;
  no custom password or token code exists.
- State-changing Better Auth requests reject untrusted `Origin` (`403 INVALID_ORIGIN`).
- CORS uses an explicit allowlist with credentials, never `*`.
- Every Notes and Sessions query includes the session user's ID in the data
  access path; cross-user access returns `404`.
- Request bodies are strict Zod objects; client-supplied `userId`, `email` and
  `id` fields are rejected.
- `500` responses return a generic message and no stack trace or SQL detail.
- Secrets live only in git-ignored `.env`; `.env.example` has placeholders only.
- All primary keys are integer `SERIAL`; table names match Prisma models.

## Conclusion

The most urgent remediation was **F-01 (rate limiting)**, fixed as the single
M7.2 change. F-02, F-03, F-05, F-06 and F-10 remain open and should be approved
and fixed one at a time in later increments; this review does not claim the
system is fully secure.

A release-gate dependency audit additionally found a high-severity ReDoS
advisory in Prisma 7's pinned `effect` 3.20.0. It was patched with an npm
override to 3.22.5 and the full gate re-run successfully (see
[`release-gate.md`](release-gate.md)).
