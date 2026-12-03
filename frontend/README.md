# Centroid frontend

The single Next.js website for Centroid. All feature areas are internal routes
inside this app — there are no separately deployed mini-sites and no
user-created projects. M9 delivered the landing page, email/password
authentication, the protected dashboard shell, the account menu and the
settings screens. M10 added the Notes workspace. M11 adds persistent
light/dark/system theming, a restrained page transition and an optional lazy 3D
hero visual. The Notes area also hosts Ideas and its Board. Safekey is the encrypted
vault area at `/workspace/safekey`.

## Stack

- Next.js 16 (App Router, Turbopack, Cache Components) + React 19
- TypeScript (strict) + ESLint
- Tailwind CSS 4
- shadcn/ui (radix-nova preset) + lucide icons
- next-themes for class-based light/dark/system themes
- Framer Motion for one restrained page transition
- React Three Fiber + Three.js for the optional landing hero visual
- Playwright for end-to-end journeys
- Vitest for API-client unit tests

Next.js 16 is version-matched: `AGENTS.md` points to the guides bundled in
`node_modules/next/dist/docs/`. Read those before changing framework code.

## Getting started

```bash
npm install
cp .env.example .env.local
npm run dev
```

Open `http://localhost:3000`. The backend must be running on
`http://localhost:5000`; without it, auth calls fail and the dashboard falls
back to placeholder labels with an offline notice.

| Variable                    | Purpose                                      |
| --------------------------- | -------------------------------------------- |
| `NEXT_PUBLIC_API_BASE_URL`  | Public backend base URL (direct mode).       |
| `BACKEND_URL`               | Runtime target for the `/api/*` proxy.       |
| `PROXY_SHARED_SECRET`       | 32+ chars; must match the backend value.     |

Never put secrets or session tokens in `NEXT_PUBLIC_*` variables or
`localStorage`. The backend sends an HTTP-only session cookie.

## Deploying to Vercel

Import the repository with `frontend/` as the project root. Vercel detects
Next.js; the default install/build commands are correct, and Node 22 is pinned
with `.nvmrc`.

**Recommended: same-origin proxy.** The browser calls `/api/*` on the Vercel
domain, `proxy.ts` forwards that to Render, and the session cookie is
first-party on the Vercel origin — so third-party-cookie blocking cannot break
sign-in.

| Variable                   | Value                                  |
| -------------------------- | -------------------------------------- |
| `BACKEND_URL`              | `https://<service>.onrender.com`       |
| `NEXT_PUBLIC_API_BASE_URL` | leave empty in proxy mode              |
| `PROXY_SHARED_SECRET`      | same value as the backend (`openssl rand -hex 32`) |

`proxy.ts` also forwards the visitor's IP to the backend so per-device rate
limiting keeps working behind the proxy. The backend accepts that header only
when `PROXY_SHARED_SECRET` matches, so the value must be identical on Vercel and
Render. If it is missing or shorter than 32 characters, the build logs a
warning and the proxy falls back to its own address for rate limiting.

**Alternative: direct cross-origin API.** Set `NEXT_PUBLIC_API_BASE_URL` to the
public API URL and leave `BACKEND_URL` unset. The backend then uses
`SameSite=None; Secure` cookies. The backend's `FRONTEND_URL` must match this
site exactly.

Changing any of these values on Vercel requires a redeploy to take effect.
A Vercel build fails fast if neither `BACKEND_URL` nor
`NEXT_PUBLIC_API_BASE_URL` is set; a missing or short `PROXY_SHARED_SECRET` only
logs a warning.

## Scripts

| Script              | Purpose                                  |
| ------------------- | ---------------------------------------- |
| `npm run dev`       | Start the dev server                     |
| `npm run build`     | Production build (Turbopack)             |
| `npm run start`     | Serve the production build               |
| `npm run lint`      | ESLint                                   |
| `npm run typecheck` | `tsc --noEmit`                           |
| `npm test`          | Vitest unit tests (API clients)          |

## Structure

```
app/
├─ layout.tsx                 # Root layout: fonts, ThemeProvider, globals
├─ page.tsx                   # Public landing page + theme menu + 3D hero
├─ not-found.tsx              # Deliberate "page not available" state
├─ globals.css                # Tailwind + light/dark tokens + type scale
├─ (auth)/
│  ├─ layout.tsx              # Public auth shell with theme menu
│  ├─ signin/page.tsx         # Email/password sign in
│  └─ signup/page.tsx         # Account creation
└─ (app)/
   ├─ layout.tsx              # Session + auth guard + ThemeSync + app shell
   ├─ dashboard/
   │  ├─ layout.tsx           # Instant-validation opt-out
   │  ├─ page.tsx             # Server wrapper (instant = false)
   │  └─ dashboard-content.tsx # Registry-driven feature launcher
   ├─ settings/
   │  ├─ layout.tsx           # Settings navigation
   │  ├─ profile/             # page wrapper + GET/PATCH form
   │  ├─ security/            # page wrapper + sessions list
   │  └─ appearance/          # page wrapper + theme picker
   └─ workspace/
      ├─ notes/
      │  └─ page.tsx          # Server wrapper (instant = false)
      └─ [feature]/page.tsx   # Coming-soon state for other feature areas
components/
├─ account-menu.tsx           # Avatar dropdown, settings links, sign out
├─ app-shell.tsx              # Header with theme menu, sidebar, transition
├─ auth-guard.tsx             # Client redirect for unauthenticated visitors
├─ brand-mark.tsx             # Theme-aware logo (black in light, white in dark)
├─ theme-favicon.tsx          # Switches the tab icon with the resolved theme
├─ session-provider.tsx       # Session from GET /api/me + refresh()
├─ theme-provider.tsx         # next-themes wrapper at the root
├─ theme-menu.tsx             # Light/Dark/System dropdown in every header
├─ theme-sync.tsx             # Applies the signed-in backend preference
├─ page-transition.tsx        # One restrained Framer Motion enter animation
├─ sidebar-nav.tsx            # usePathname-based nav behind Suspense
├─ coming-soon.tsx            # Reusable unavailable-feature state
├─ landing/
│  ├─ hero-visual.tsx         # Eligibility checks + static SVG fallback
│  └─ hero-scene.tsx          # Lazy R3F wireframe icosahedron (desktop only)
├─ notes/
│  ├─ notes-tabs.tsx          # Notes / Ideas / Board sections
│  ├─ notes-workspace.tsx     # Notes search, filters, pagination, CRUD
│  ├─ ideas-workspace.tsx     # Ideas editor with status filters + search
│  ├─ board-workspace.tsx     # Drag-and-drop board over the same ideas
│  ├─ note-card.tsx           # Title, preview, edit/archive/delete actions
│  ├─ note-editor-dialog.tsx  # Create/edit form with validation
│  └─ delete-note-dialog.tsx  # Destructive confirmation
└─ ui/                        # shadcn/ui primitives (incl. dialog, textarea)
lib/
├─ api/
│  ├─ client.ts               # apiFetch + ApiError + cancellation
│  ├─ auth-client.ts          # Better Auth sign-in/up/out (token dropped)
│  ├─ applications.ts         # Read-only registry calls
│  ├─ notes.ts                # Notes CRUD + query serialization
│  ├─ ideas.ts                # Ideas CRUD + board move helper
│  ├─ theme.ts                # Appearance GET/PATCH + preference guard
│  ├─ auth.ts                 # getCurrentUser
│  ├─ config.ts               # Public API base URL
│  └─ types.ts                # DTOs from the frozen backend contract
├─ use-hydrated.ts            # Hydration-safe client snapshot
├─ use-media-query.ts         # Hydration-safe matchMedia subscription
└─ utils.ts                   # cn() from shadcn
tests/
├─ api-client.test.ts
├─ auth-client.test.ts
├─ notes-client.test.ts
└─ theme-client.test.ts
```
e2e/
├─ global-setup.ts            # Removes stale e2e_* accounts before the suite
├─ global-teardown.ts         # Removes every account created by the suite
├─ helpers.ts                 # Dummy account + UI sign-in helpers
├─ critical-journeys.spec.ts  # Auth, theme, notes CRUD, coming-soon
└─ security-and-accessibility.spec.ts # Isolation, validation, mobile basics
playwright.config.ts          # Own backend :5100 and frontend :3100
```

## Design system

Fonts come from `centroid_design_system.md` and are loaded with `next/font`:

| Role     | Font                 | CSS variable           |
| -------- | -------------------- | ---------------------- |
| Display  | Wix Madefor Display  | `--font-wix-madefor`   |
| Body/UI  | Instrument Sans      | `--font-instrument`    |
| Metadata | Red Hat Mono         | `--font-red-hat-mono`  |

`app/globals.css` maps the palette onto Tailwind 4 through `@theme inline`.
Use the semantic names rather than raw hex:

| Token                      | Example utility               | Use                         |
| -------------------------- | ----------------------------- | --------------------------- |
| `background`               | `bg-background`               | Page canvas (`#f8f9fb`)     |
| `foreground`               | `text-foreground`             | Primary text                |
| `surface-container-lowest` | `bg-surface-container-lowest` | Elevated cards (`#ffffff`)  |
| `surface-container-low`    | `bg-surface-container-low`    | Subtle panels               |
| `outline-variant`          | `border-outline-variant`      | 1px hairline outlines       |
| `primary`                  | `bg-primary`                  | Actions, active nav         |
| `tertiary`                 | `text-tertiary`               | Warm accent                 |
| `focus`                    | `focus-visible:ring-focus`    | Focus rings                 |
| `error` / `success`        | `text-destructive`            | Validation and status text  |

The type scale is available as utility classes: `type-display-lg`,
`type-headline-lg`, `type-headline-md`, `type-title-lg`, `type-title-md`,
`type-body-lg`, `type-body-md`, `type-body-sm`, `type-label-md`, `type-mono-sm`.
Metadata, IDs and counts use `type-mono-sm` with tabular numerals.

Light tokens live in `:root` and a complete dark override lives under `.dark`.
`next-themes` applies one of those classes before hydration, so signed-out
visitors never see a flash of the wrong theme. `suppressHydrationWarning` on
`<html>` is required for the injected script. The header brand mark uses the
same signal: black line art in light mode, white in dark mode, and the tab icon
follows `resolvedTheme` through `ThemeFavicon`.

## Authentication flow

- `(auth)/signin` and `(auth)/signup` post to Better Auth through
  `lib/api/auth-client.ts`: `/api/auth/sign-in/email`,
  `/api/auth/sign-up/email`, `/api/auth/sign-out`.
- The auth client uses `credentials: "include"` and deliberately drops the
  token Better Auth returns. The HTTP-only cookie is the only session state.
- `SessionProvider` calls `GET /api/me/bootstrap` on mount (user + appearance in
  one request) and exposes `refresh()` so the header updates after a profile
  edit. It never reads `localStorage`.
- The sign-in/sign-up response already contains the user, so it is handed to the
  app shell through in-memory `lib/session-seed.ts`. The dashboard renders
  immediately while the bootstrap request revalidates in the background.
- `BackendWarmup` pings `/api/health` while the auth form is open, overlapping a
  possible Render cold start with the time spent typing.
- `AuthGuard` redirects unauthenticated visitors to `/signin`. This is a UX
  guard only — the backend enforces authorization on every route.
- `AccountMenu` links to the settings screens and signs out via Better Auth.
- Authenticated segments export `instant = false` because their content waits
  on the client-side session check. `instant` cannot live in client components,
  so each interactive page is a thin server wrapper (`instant = false`) around
  a co-located `"use client"` component.

Google OAuth, OTP/magic links, password reset and email verification delivery
are intentionally not implemented; their controls render as disabled "coming
soon" states. Account deletion archives the account and revokes its sessions
through `DELETE /api/me`.

## API client

`lib/api/client.ts` is the single fetch entry point for the standard envelope:

- Base URL from `NEXT_PUBLIC_API_BASE_URL`; when empty, requests stay relative
  on `/api/*` and use the Vercel proxy.
- Always sends `credentials: "include"` so the HTTP-only session cookie is used.
- Parses the frozen response envelope and maps every failure to `ApiError`
  with `status`, stable `code` and safe `details`.
- Supports caller cancellation via `AbortSignal` and a 45s default timeout
  (enough for a Render free-tier cold start).
- Never stores tokens and never injects an `Authorization` header unless a
  caller explicitly supplies one.

Typed helpers: `getBootstrap()`, `getCurrentUser()`, `listApplications()`, `getApplication()`,
`listNotes()`, `getNote()`, `createNote()`, `updateNote()`, `deleteNote()`,
`listIdeas()`, `getIdea()`, `createIdea()`, `updateIdea()`, `moveIdea()`,
`deleteIdea()`, `getAppearance()` and `updateAppearance()`, plus the Better Auth
client in `lib/api/auth-client.ts`. The registry is read-only by design — no
create/update/delete helpers exist for applications.

## Notes workspace

`/workspace/notes` is the first fully implemented feature area:

- **List and filter** — active notes only. Deleted notes are not shown in the
  workspace. Nine notes per page with backend-provided pagination.
- **Search** — debounced 300ms and sent as a trimmed `search` value. The
  backend rejects an empty search, so the parameter is omitted when blank.
- **Create and edit** — the dialog validates a 1–200 character title and a rich
  text body. Edits autosave 800 ms after typing stops: the first save creates
  the note and later saves update it. A live status line shows `Saving…`,
  `All changes saved`, `Unsaved changes` or a retryable error, and **Done**
  flushes any pending save before closing.
- **Delete** — confirmation, then `DELETE /api/notes/:id`. The row's status
  becomes `archived` and it is no longer shown in the workspace.
- **No refetch after autosave** — the saved row is merged into the visible page
  locally. A list request is only made when search or pagination means the
  backend alone knows which rows belong on screen.
- **States** — skeleton loading, inline API errors with retry, and distinct
  empty states for no notes and no search matches.
- Ownership is enforced by the backend; the UI never sends a `userId`.

## Theme, motion and 3D

- **Theme menu** — every header (landing, auth, authenticated shell) has a
  Light/Dark/System dropdown. Signed-out changes are stored by `next-themes` in
  `centroid-theme`; signed-in changes also `PATCH /api/settings/appearance`.
- **Backend reconciliation** — the account preference arrives with the session
  bootstrap, and `ThemeSync` applies it inside `AuthGuard`, so the account
  preference wins without a separate request. If a PATCH fails, the menu and
  settings form restore the previous theme and show an inline error.
- **Motion** — `PageTransition` applies one short opacity/6px enter animation
  keyed by pathname in the authenticated shell. It lives behind `<Suspense>`
  because `usePathname()` is request-time in Next 16. `useReducedMotion()` and
  the existing CSS media query remove the animation entirely for users who ask
  for reduced motion.
- **3D** — the landing hero loads `hero-scene.tsx` through `next/dynamic`
  (`ssr: false`). A small React Three Fiber wireframe icosahedron rotates
  slowly in a theme-aware primary colour. It mounts only after hydration on
  viewports of at least 1024px and only when reduced motion is off; the server,
  mobile and reduced-motion paths render a static SVG instead. No camera
  controls are exposed and DPR is capped for performance.
- Hydration-safe `useHydrated()` and `useMediaQuery()` use
  `useSyncExternalStore` rather than setState-in-effect, which keeps the
  Next/ESLint server/client rules satisfied.

## End-to-end tests (M12)

Run `npm run test:e2e`. Playwright builds both apps and starts them on
dedicated ports (backend `:5100`, frontend `:3100`) so it never reuses a
developer's running server. It uses disposable `e2e_*@example.com` accounts and
deletes them in global teardown; no real credentials or production data are
used.

Covered journeys:
- sign-up → sign-in → theme selection (backend-persisted) → notes
  create/edit/delete and verify deleted notes are hidden → sign-out →
  protected-route redirect;
- signed-out theme persistence and Home/About section tracking;
- ideas editor inside Notes, then the same idea moved on the Board;
- coming-soon state for an unimplemented feature;
- `401` on unauthenticated notes, cross-user `404` for guessed note IDs and
  stable `400 VALIDATION_ERROR`;
- 375px layout with no horizontal overflow and named controls.

The E2E frontend uses its own `.next-e2e` directory to avoid Next's
single-dev-server lock, and artifacts are Git-ignored.

## Notes area: Notes, Ideas and Board

`/workspace/notes` is one feature area with three tabs:

- **Notes** — the existing list/create/edit/archive/delete workspace.
- **Ideas** — Mindspace-style editor with status (`planned`, `in_progress`,
  `feature_request`, `completed`), search, filters and a per-idea detail pane.
- **Board** — the same ideas in four drag-and-drop columns, with quick add and
  a status menu on each card. Moves call `PATCH /api/ideas/:id/move` and revert
  on failure. “Manage ideas” jumps back to the Ideas tab.

Ideas are owned by the session user; the UI never sends a `userId`.

## Expense Tracker

`/workspace/expense-tracker` is one built-in feature area with four tabs:
Overview, Income, Expenses and Reports. It ports the Expense Tracker
reference project into Centroid: income/expense ledgers with edit and soft
delete, client-side sorting/filtering/pagination and CSV export, charts for
cash flow and category mixes, year/month reports with a backend-generated PDF
statement, and a display currency switcher using cached exchange rates. All
amounts are stored in USD; conversion is display-only. Deleting sets
`status: archived`; archived rows are not shown in the workspace.

## Feature availability

`notes`, `safekey` and `expenses` are `available`. Deleting a note, idea,
vault, entry, income or expense
sets its status to `archived`; archived records are hidden from the workspace.
There is no separate archive or restore action.

## M11 verification (actually run)

| Check | Result |
| ----- | ------ |
| `npm run lint` | exit 0 |
| `npm run typecheck` | exit 0 |
| `npm test` | 24/24 tests passed (API, auth, notes, ideas, theme clients) |
| `npm run build` | exit 0; 10 routes generated |
| Dev smoke | `/`, `/signin`, `/signup`, `/dashboard`, `/settings/*`, `/workspace/notes`, `/workspace/tasks` → 200; no instant-navigation warnings or dev errors |
| Theme HTML | landing HTML contains the `centroid-theme` pre-hydration script and the `prefers-color-scheme` listener; theme menu present on landing and auth headers |
| CSS tokens | built CSS contains both light (`#f8f9fb`) and dark (`#111415`) canvas tokens plus the display font |
| 3D lazy chunk | WebGL/icosahedron code is in a separate ~902 kB chunk; server HTML contains the static SVG fallback, not the canvas |
| Live appearance flow | sign up → default `system` → PATCH `dark` → re-read `dark` → PATCH `system` all 200; unsupported `blue` → `400 VALIDATION_ERROR` |
| Database cleanup | 0 users, 0 sessions, 0 accounts, 0 notes, 0 ideas; 2 registry rows retained |

## Previous gate (M10)

18/18 tests, lint/typecheck/build clean; live Notes create/paginate/search/edit/
archive/delete flow verified; database cleaned.

## M12 verification (actually run)

| Check | Result |
| ----- | ------ |
| `npm run test:e2e` | 9/9 Playwright journeys passed against production builds |
| `npm test` | 24/24 frontend and 39/39 backend tests passed |
| lint / typecheck | exit 0 in both packages |
| `npm run build` | exit 0 in both packages |
| `npm audit --omit=dev --audit-level=high` | 0 vulnerabilities in both packages |
| E2E cleanup | 0 `e2e_*` accounts left; cascading notes/sessions/accounts removed |
| Release review | [`../docs/production-readiness.md`](../docs/production-readiness.md) — read-only, no deployment performed |

## Release handoff

M12 is the final blueprint milestone. Production deployment, domain/HTTPS,
secret storage, migrations, backup restore drill and monitoring are documented
in [`../docs/operations-and-recovery.md`](../docs/operations-and-recovery.md)
and require explicit approval. The known hydration mismatch was intentionally
left unchanged.
