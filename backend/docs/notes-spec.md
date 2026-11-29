# Notes â€” feature specification (M6.1)

**Status:** approved for backend implementation. This is a built-in feature area
inside the single Centroid application. It is **not** a separate website, and
there is **no** user-facing project/application creation. The internal page will
live at `/workspace/notes`; the frontend is implemented later (M10).

Assumption: "Notes" was selected as the first real feature area from the
developer registry because it is the blueprint's CRUD example and the first
placeholder entry. The name and behavior can be replaced before frontend work.

## User stories

- As a signed-in user, I can create a note with a title and body.
- As a signed-in user, I can list my own notes, newest first, with pagination
  and simple text search.
- As a signed-in user, I can delete a note; its status becomes `archived`, it
  leaves the active list and remains visible under Deleted for reference.
- As a signed-in user, I can read, edit and delete only my own notes.
- As a signed-in user, I never see or modify another user's note, even when I
  guess their note ID.

## Data entity

`Note` (table name matches the Prisma model, integer auto-increment ID):

| Field       | Type      | Rules                                            |
| ----------- | --------- | ------------------------------------------------ |
| `id`        | Int       | Primary key, `SERIAL`.                           |
| `userId`    | Int       | FK to `User`, `onDelete: Cascade`.               |
| `title`     | String    | Trimmed, 1â€“200 characters.                       |
| `content`   | String    | 0â€“20,000 characters, defaults to `""`.           |
| `status`    | ContentStatus | Defaults to `active`; `archived` after delete.                             |
| `createdAt` | DateTime  | UTC, set on create.                              |
| `updatedAt` | DateTime  | UTC, updated on write.                           |

Indexes: `@@index([userId, createdAt, id])` for the default list and
`@@index([userId, status])` for archived filtering.

## Ownership rules

- The acting user always comes from the validated session (`req.userId`).
- `userId` is never accepted from a request body or query string.
- Every read, update and delete includes `userId` in its database `where`
  clause; ownership is enforced in the service/data-access layer.
- A note belonging to another user is indistinguishable from a missing note:
  `404 NOTE_NOT_FOUND`.
- The response DTO excludes `userId`.

## Endpoints

Base path `/api`, all require a valid session.

| Method | Path                   | Purpose                                  |
| ------ | ---------------------- | ---------------------------------------- |
| GET    | `/api/notes`           | List own notes (paginated, filtered)     |
| POST   | `/api/notes`           | Create a note                            |
| GET    | `/api/notes/:noteId`   | Read one own note                        |
| PATCH  | `/api/notes/:noteId`   | Update one own note                      |
| DELETE | `/api/notes/:noteId`   | Delete one own note                      |

### Query parameters (list)

| Param      | Type    | Default | Rules                                      |
| ---------- | ------- | ------- | ------------------------------------------ |
| `page`     | number  | `1`     | `>= 1` (shared pagination schema)          |
| `pageSize` | number  | `20`    | `1..100`                                   |
| `status`   | enum    | `active` | `"active"` / `"archived"`  |
| `search`   | string  | â€”       | Trimmed, 1â€“100 chars, case-insensitive     |

Unknown query parameters are rejected (`400 VALIDATION_ERROR`). Stable order is
`createdAt` descending, then `id` descending.

### Request bodies

Create (strict):

```json
{
  "title": "Meeting notes",
  "content": "Discussed the roadmap.",
  "status": "active"
}
```

- `title` required, trimmed, 1â€“200 chars.
- `content` optional, max 20,000 chars, defaults to `""`.
- `status` cannot be supplied by clients; deleting archives the row.

Update (strict, at least one field):

```json
{ "title": "Renamed" }
```

Path parameter `noteId` must be a positive integer.

### Response DTO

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

List response uses the shared `PaginatedData` shape: `{ items, pagination }`.
Delete returns `data: null` with a `200` success envelope.

### Error responses

| HTTP | Code               | When                                                |
| ---- | ------------------ | --------------------------------------------------- |
| 400  | `VALIDATION_ERROR` | Bad body, params or query.                          |
| 401  | `UNAUTHENTICATED`  | No valid session.                                   |
| 404  | `NOTE_NOT_FOUND`   | Missing note or a note owned by another user.       |

## Empty and boundary states

- Empty list returns `items: []` with correct pagination metadata â€” not an error.
- Active notes are listed by default; `?status=archived` lists deleted notes.
- Search that matches nothing returns an empty list.
- `page` beyond the last page returns an empty list with `hasNextPage: false`.
- Creating with an empty title or overlong content returns `400`.

## Acceptance criteria

- [x] Schema and migration exist with integer IDs, matching table name, owner FK
      and indexes.
- [x] Zod schemas cover params, query and bodies; DTOs are explicit.
- [x] Service derives the acting user from the session and scopes every query.
- [x] Routes/controllers use the four-layer structure and shared conventions.
- [x] List endpoint supports validated pagination, filters and stable ordering.
- [x] Integration tests cover success, invalid input, unauthenticated access,
      empty states, pagination and cross-user isolation.
- [x] API contract documented in `API.md`; registry marks notes `available`.

