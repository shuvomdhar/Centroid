# Centroid API contract

No user-facing delete endpoint performs a hard delete: notes, ideas, vaults,
fields, entries, income, expenses and accounts are retained with
`status: archived` (or `archive` for accounts). The UI labels those records
Deleted. Session revocation and sign-out remove only auth session rows.

This document describes the implemented backend contract. The dev base URL is
`http://localhost:5000`; every application route is mounted under `/api`.

State-changing Better Auth requests require an `Origin` header that matches
`FRONTEND_URL`. Browser clients rely on the HTTP-only session cookie; do not
store the token returned by Better Auth's own endpoints in `localStorage`.

## Response envelope

Every response uses the same envelope:

```json
{
  "status": "success",
  "message": "Applications retrieved",
  "timestamp": "2026-11-27T19:47:28.000+05:30",
  "data": {},
  "errorCode": "",
  "meta": {
    "db_query_ms": 0,
    "total_api_ms": 9,
    "middleware_ms": 0,
    "auth_ms": 8,
    "db_wall_ms": 0,
    "db_query_count": 0,
    "service_ms": 0,
    "external_ms": 0,
    "cpu_ms": 1
  }
}
```

| `status`  | Meaning                                  |
| --------- | ---------------------------------------- |
| `success` | Request succeeded (`2xx`).               |
| `fail`    | Expected rejection (`401`, `403`, `404`). |
| `error`   | Validation or unexpected error.          |

`errorCode` is a stable machine-readable code. Stack traces, SQL errors,
tokens and secrets are never returned.

## Errors

| HTTP | `errorCode`             | When                                             |
| ---- | ----------------------- | ------------------------------------------------ |
| 400  | `VALIDATION_ERROR`      | Zod validation failed for body/params/query.     |
| 400  | `INVALID_JSON`          | Malformed JSON request body.                     |
| 401  | `UNAUTHENTICATED`       | Missing, expired or revoked session.             |
| 403  | `INVALID_ORIGIN`        | Better Auth rejected an untrusted `Origin`.      |
| 429  | `RATE_LIMITED`          | Auth endpoint rate limit exceeded (`Retry-After` header included). |
| 503  | `NOT_READY`             | Required dependency unavailable on `GET /api/ready`. |
| 404  | `USER_NOT_FOUND`        | Session user no longer exists.                   |
| 404  | `APPLICATION_NOT_FOUND` | Unknown or disabled registry key.                |
| 404  | `NOTE_NOT_FOUND`        | Missing note or a note owned by another user.    |
| 404  | `SESSION_NOT_FOUND`     | Session does not belong to the caller.           |
| 422  | auth library codes      | Better Auth business errors (duplicate email…).  |
| 500  | —                       | Unexpected error; details are logged server-side.|

Validation errors include `data` entries of `{ field, message }`.

## Pagination

Paginated lists return this shape in `data`:

```json
{
  "items": [{}],
  "pagination": {
    "page": 1,
    "pageSize": 20,
    "total": 5,
    "totalPages": 1,
    "hasNextPage": false,
    "hasPreviousPage": false
  }
}
```

Query parameters (shared Zod schema, strict — unknown parameters are rejected):

| Param      | Type   | Default | Range   |
| ---------- | ------ | ------- | ------- |
| `page`     | number | `1`     | `>= 1`  |
| `pageSize` | number | `20`    | `1..100`|

Stable ordering: `GET /api/applications` orders by `displayOrder` then `label`;
`GET /api/sessions` orders by `createdAt` descending; `GET /api/notes` orders by
`createdAt` descending then `id` descending.

## Authentication (Better Auth)

Mounted at `/api/auth/*` before `express.json()`. Exact routes are owned by
Better Auth; the commonly used ones are:

| Method | Path                      | Auth | Purpose                       |
| ------ | ------------------------- | ---- | ----------------------------- |
| POST   | `/api/auth/sign-up/email` | No   | Register with email/password  |
| POST   | `/api/auth/sign-in/email` | No   | Sign in                       |
| POST   | `/api/auth/sign-out`      | Yes  | Revoke current session        |
| GET    | `/api/auth/get-session`   | No   | Current session payload       |
| GET    | `/api/auth/ok`            | No   | Auth liveness probe           |

Google OAuth, OTP/magic links, password reset and email delivery are not
implemented. Image/document upload is a future task; there is no upload route.

Sign-in is limited to 10 attempts and sign-up to 60 registrations per hour, per
client IP. Exceeding the limit returns `429 RATE_LIMITED` with a `Retry-After`
header. The limiter is in-process; use a shared store before horizontal scaling.

## Application routes

All routes below require a valid session unless marked otherwise. The acting
user is always derived from the session, never from the request body.

### Public

| Method | Path         | Purpose                          |
| ------ | ------------ | -------------------------------- |
| GET    | `/api`       | Welcome message                  |
| GET    | `/api/time`  | Server time                      |
| GET    | `/api/health`| Liveness check                   |
| GET    | `/api/ready` | Readiness check (database)       |

### Authenticated

| Method | Path                       | Request                                    | Success data                     |
| ------ | -------------------------- | ------------------------------------------ | -------------------------------- |
| GET    | `/api/me`                  | —                                          | Safe user DTO (numeric `id`)     |
| GET    | `/api/profile`             | —                                          | Profile DTO incl. `image`        |
| PATCH  | `/api/profile`             | `{ name?, image? }` (at least one)         | Updated profile DTO              |
| GET    | `/api/settings/appearance` | —                                          | `{ theme }`                      |
| PATCH  | `/api/settings/appearance` | `{ theme }` ∈ light/dark/system            | `{ theme }`                      |
| GET    | `/api/sessions`            | pagination query                           | `PaginatedData<SessionDTO>`      |
| DELETE | `/api/sessions/:sessionId` | positive integer path param                | `null`                           |
| GET    | `/api/applications`        | pagination query                           | `PaginatedData<ApplicationDTO>`  |
| GET    | `/api/applications/:key`   | lowercase slug path param                  | `ApplicationDTO`                 |
| GET    | `/api/notes`               | pagination + `status` + `search`           | `PaginatedData<NoteDTO>`         |
| POST   | `/api/notes`               | `{ title, content? }`                      | `NoteDTO`                        |
| GET    | `/api/notes/:noteId`       | positive integer path param                | `NoteDTO`                        |
| PATCH  | `/api/notes/:noteId`       | `{ title?, content? }`                     | `NoteDTO`                        |
| DELETE | `/api/notes/:noteId`       | positive integer path param                | `null`                           |
| GET    | `/api/ideas`               | pagination + `status` + `boardStatus` + `search` | `PaginatedData<IdeaDTO>`   |
| POST   | `/api/ideas`               | `{ title, description?, boardStatus?, … }` | `IdeaDTO`                        |
| GET    | `/api/ideas/:ideaId`       | positive integer path param                | `IdeaDTO`                        |
| PATCH  | `/api/ideas/:ideaId`       | `{ title?, description?, boardStatus?, … }` | `IdeaDTO`                       |
| PATCH  | `/api/ideas/:ideaId/move`  | `{ boardStatus, position? }`               | `IdeaDTO`                        |
| DELETE | `/api/ideas/:ideaId`       | positive integer path param                | `null`                           |
| GET    | `/api/safekey/folders`     | pagination + `status` + `search`           | `PaginatedData<SafekeyFolderDTO>` |
| POST   | `/api/safekey/folders`     | `{ name, description?, color?, icon?, template? }` | `SafekeyFolderDTO`      |
| GET    | `/api/safekey/folders/:folderId` | positive integer path param         | `SafekeyFolderDTO`               |
| PATCH  | `/api/safekey/folders/:folderId` | `{ name?, description?, color?, icon? }` | `SafekeyFolderDTO`      |
| DELETE | `/api/safekey/folders/:folderId` | positive integer path param         | `null`                           |
| GET    | `/api/safekey/folders/:folderId/columns` | `status` (`active`/`archived`)            | `SafekeyColumnDTO[]`             |
| POST   | `/api/safekey/folders/:folderId/columns` | `{ name, type?, isSecret?, isRequired? }` | `SafekeyColumnDTO` |
| PUT    | `/api/safekey/folders/:folderId/columns/order` | `{ ids }`                  | `SafekeyColumnDTO[]`             |
| PATCH  | `/api/safekey/columns/:columnId` | `{ name?, type?, isSecret?, isRequired? }` | `SafekeyColumnDTO`     |
| DELETE | `/api/safekey/columns/:columnId` | positive integer path param        | `null`                           |
| GET    | `/api/safekey/folders/:folderId/items` | pagination + `status` + `search` | `PaginatedData<SafekeyItemDTO>` |
| POST   | `/api/safekey/folders/:folderId/items` | `{ title, notes?, values? }`  | `SafekeyItemDTO`                 |
| GET    | `/api/safekey/items/:itemId` | positive integer path param             | `SafekeyItemDTO`                 |
| PATCH  | `/api/safekey/items/:itemId` | `{ title?, notes?, values? }`           | `SafekeyItemDTO`                 |
| DELETE | `/api/safekey/items/:itemId` | positive integer path param             | `null`                           |
| GET    | `/api/safekey/items/:itemId/reveal/:columnId` | secret value       | `{ value }`                      |
| GET    | `/api/safekey/search`       | `q` + `limit` (1–100)                     | `SafekeySearchHit[]`             |
| GET    | `/api/expense-tracker/incomes` | pagination + `status` + `month` + `search` | `PaginatedData<IncomeDTO>`   |
| POST   | `/api/expense-tracker/incomes` | `{ month, source, category?, amount, note? }` | `IncomeDTO`                |
| PATCH  | `/api/expense-tracker/incomes/:id` | partial income body                  | `IncomeDTO`                      |
| DELETE | `/api/expense-tracker/incomes/:id` | positive integer path param         | `null`                           |
| GET    | `/api/expense-tracker/expenses` | pagination + `status` + `month` + `category` + `search` | `PaginatedData<ExpenseDTO>` |
| POST   | `/api/expense-tracker/expenses` | `{ spentOn, title, category?, amount, paymentMethod?, note? }` | `ExpenseDTO` |
| PATCH  | `/api/expense-tracker/expenses/:id` | partial expense body              | `ExpenseDTO`                     |
| DELETE | `/api/expense-tracker/expenses/:id` | positive integer path param        | `null`                           |
| GET    | `/api/expense-tracker/overview` | `month=YYYY-MM` (default current)      | monthly overview object          |
| GET    | `/api/expense-tracker/reports`  | `year` + optional `month`              | report object                    |
| GET    | `/api/expense-tracker/export/pdf` | `year` + optional `month` + `currency` | `application/pdf` stream      |
| POST   | `/api/password/verify-email` | `{ email }`                             | `{ email, verified }`            |
| POST   | `/api/password/change`       | `{ email, newPassword, confirmPassword }` | `{ updated }`                 |
| DELETE | `/api/me`                    | authenticated session                   | `null` (archives the account)  |

### Profile DTO

```json
{
  "id": 1,
  "name": "Jane Doe",
  "email": "jane@example.com",
  "emailVerified": false,
  "image": "https://example.com/avatar.png",
  "createdAt": "2026-11-27T19:19:06.955Z",
  "updatedAt": "2026-11-27T19:19:06.955Z"
}
```

`PATCH /api/profile` accepts `name` (trimmed, 1–100 chars) and/or `image`
(valid URL, ≤2048 chars, or `null` to clear). `image` is a reference URL only;
there is no upload endpoint. Identity fields (`email`, `id`, `userId`) are
rejected.

### Session DTO

```json
{
  "id": 3,
  "createdAt": "2026-11-27T19:19:06.955Z",
  "updatedAt": "2026-11-27T19:19:06.955Z",
  "expiresAt": "2026-12-04T19:19:06.955Z",
  "ipAddress": null,
  "userAgent": null,
  "current": true
}
```

Raw session tokens are never returned. Revoking another user's session returns
`404 SESSION_NOT_FOUND`.

### Notes (first implemented feature area)

`NoteDTO`:

```json
{
  "id": 12,
  "title": "Meeting notes",
  "content": "Discussed the roadmap.",
  "status": "active",
  "createdAt": "2026-11-28T02:00:00.000Z",
  "updatedAt": "2026-11-28T02:00:00.000Z"
}
```

- `title` is trimmed, 1–200 chars; `content` is optional (max 20,000 chars,
  defaults to `""`).
- `status` is `active` or `archived`. Creating always produces `active`;
  `DELETE` sets `archived` (soft delete). There is no archive/restore endpoint.
- Unknown fields and client-supplied `userId` are rejected. A partial update
  must contain at least one allowed field and cannot change `status`.
- List ordering is `createdAt` descending then `id` descending. `status`
  defaults to `active`; `?status=archived` lists deleted notes. `search` is a
  case-insensitive match on title and content (1–100 chars).
- Every query is scoped to the session user; another user's note returns
  `404 NOTE_NOT_FOUND` for read, update and delete.
- Empty lists return `items: []` with correct pagination metadata.

Full specification: [docs/notes-spec.md](docs/notes-spec.md).

### Ideas (Notes area: editor and board)

`IdeaDTO`:

```json
{
  "id": 7,
  "title": "Roadmap idea",
  "description": "Long form detail",
  "descriptionText": "Long form detail",
  "boardStatus": "in_progress",
  "status": "active",
  "position": 0,
  "createdAt": "2026-11-28T02:00:00.000Z",
  "updatedAt": "2026-11-28T02:00:00.000Z"
}
```

- `boardStatus` is one of `planned`, `in_progress`, `feature_request`,
  `completed`. `status` is the lifecycle (`active` or `archived`).
- Creating always produces `active`; `DELETE` sets `archived` (soft delete).
  Deleted ideas leave the Board and the default list, and appear under Deleted.
- `title` is trimmed, 1–200 chars; `description` and `descriptionText` are
  optional strings up to 20,000 chars; `position` is a non-negative integer.
- Unknown fields and client-supplied `userId` are rejected. A partial update
  must contain at least one allowed field and cannot change `status`.
- `GET /api/ideas` supports `status`, `boardStatus` and a case-insensitive
  `search` on title and `descriptionText` (1–100 chars), ordered by `position`,
  `createdAt` and `id` for board columns.
- `PATCH /api/ideas/:ideaId/move` changes the board column and, when `position`
  is omitted, appends the idea to the target column.
- Every query is scoped to the session user; another user's idea returns
  `404 IDEA_NOT_FOUND` for read, update, move and delete.

### Safekey (encrypted vaults)

Safekey lives at `/workspace/safekey` and is mounted under `/api/safekey`.
Every route is session-scoped; ownership is enforced in the service layer.

- `SafekeyFolderDTO`: `{ id, name, description, color, icon, status,
  itemCount, columnNames, columns, createdAt, updatedAt }`.
- `SafekeyColumnDTO`: `{ id, name, type, isSecret, isRequired, position }`.
- `SafekeyItemDTO`: `{ id, title, notes, status, folderId, folderName,
  values, createdAt, updatedAt }`. Each value is
  `{ columnId, name, type, isSecret, value, hasValue }`; secret `value` is
  always `null` in list/detail responses.
- Column types: `text`, `password`, `email`, `username`, `url`, `note`,
  `number`, `date`. Password fields are always secret.
- Templates: `blank`, `login`, `social`, `api`, `banking`, `identity`.
- Secrets are encrypted with AES-256-GCM using `SAFEKEY_ENCRYPTION_KEY` and an
  AAD of `v1:{userId}:{itemId}:{columnId}`, so a value cannot be moved between
  users, entries or fields. Use `GET /api/safekey/items/:itemId/reveal/:columnId`
  to read one secret; the UI hides it again after 20 seconds.
- Changing a column's secrecy encrypts or decrypts all of its stored values.
- Deleting a vault, entry or field sets `status` to `archived`; rows and their
  stored values are retained and the frontend labels them Deleted. There is no
  restore endpoint. Clearing a field's value archives that value too.
- `GET /api/safekey/search?q=…&limit=…` searches titles, notes and non-secret
  values across all active vaults. Queries shorter than two characters return
  an empty list.

### Expense Tracker (`/workspace/expense-tracker`)

- `IncomeDTO`: `{ id, month: "YYYY-MM", source, category, amount, note,
  status, createdAt, updatedAt }`.
- `ExpenseDTO`: `{ id, spentOn: "YYYY-MM-DD", title, category, amount,
  paymentMethod, note, status, createdAt, updatedAt }`.
- Amounts are stored in USD with 8 decimals. The frontend converts them for
  display only, using rates from `open.er-api.com` cached for 12 hours.
- Income categories: `salary`, `freelance`, `business`, `investment`, `gift`,
  `other`. Expense categories: `food`, `housing`, `transport`, `shopping`,
  `health`, `entertainment`, `education`, `bills`, `travel`, `other`.
  Payment methods: `card`, `cash`, `bank`, `mobile`, `other`.
- Creating sets `status: active`; deleting sets `archived` (soft delete). The
  frontend labels archived rows Deleted. There is no archive/restore endpoint.
- `GET /api/expense-tracker/overview` returns month totals, a 12-month cash-flow
  series, category splits and six recent rows of each kind.
- `GET /api/expense-tracker/reports` returns period totals, yearly totals,
  monthly series, daily outflow (month mode), category splits and insights.
- `GET /api/expense-tracker/export/pdf` streams a generated PDF statement.

### Account status

The `User` table has a `status` column: `active`, `inactive`, `archive` or
`failure`. Better Auth database hooks set `active` when a user is created or a
session is opened, and `inactive` on sign-out when no sessions remain. An
unexpected 5xx on an authenticated route sets `failure`; `DELETE /api/me`
soft-deletes by setting `archive` and revoking all sessions. Archived accounts
are rejected with `403 ACCOUNT_ARCHIVED` and cannot open a new session.

### Change password (signed-in user)

The settings flow has two steps. `POST /api/password/verify-email` confirms the
supplied email belongs to the signed-in account; a mismatch returns `400
EMAIL_MISMATCH`. `POST /api/password/change` re-checks the email, requires
`newPassword === confirmPassword`, and stores a freshly hashed Better Auth
credential password. No email delivery, token or OTP is involved. Other
sessions remain valid.

### Application DTO (developer-managed registry)

```json
{
  "key": "notes",
  "label": "Notes",
  "description": "Capture and organise personal notes.",
  "route": "/workspace/notes",
  "iconKey": "notebook",
  "status": "available",
  "displayOrder": 10
}
```

- `status` is `available`, `coming_soon` or `disabled`.
- `disabled` entries are omitted from the list and return `404` on detail.
- The registry contains only built-in feature areas. There are deliberately no
  `POST`, `PATCH`, `PUT` or `DELETE` routes for ordinary users.
- Source of truth: `src/modules/Applications/registry.ts`. After editing it,
  run `npm run prisma:seed` to sync the database.

## Account deletion policy

`DELETE /api/v1/account` is not implemented. When added it must require
re-authentication/confirmation, revoke all sessions, and cascade the user's
`Session`, `Account`, `UserSettings`, `Note` and `Idea` rows. Personal data must not be
retained beyond legal/security obligations.

## Tests

`npm test` runs Vitest + Supertest integration tests against the development
database. It refuses to run when `APP_ENV` or `NODE_ENV` is `production`, and
cleans up the users it creates. Coverage includes validation, authentication,
ownership/cross-user isolation, pagination and the read-only registry.
