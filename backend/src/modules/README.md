# Modules

Each feature lives in its own folder under `src/modules` and follows the same
four-layer layout:

```
<ModuleName>/
├─ controllers/   # Parse request -> call service -> send response
├─ routes/        # Express Router, wire middleware + controllers
├─ services/      # Business logic and Prisma queries
└─ validators/    # Zod schemas for request payloads
```

Optional module-level files (use when needed):

- `<module>.error.ts` — domain-specific errors
- `types/` — module-local TypeScript types
- `constants.ts` — module constants

## Adding a module

1. Create the four folders above.
2. Add `<name>.route.ts` in `routes/` and export an Express `Router`.
3. Import the router in `src/core/router.ts` and mount it:

```ts
router.use("/your-feature", YourFeatureRouter);
```

4. Use the shared utilities:
   - `@utils/handlers/response.handlers` for API responses
   - `@utils/handlers/appError.handlers` for expected errors
   - `@utils/helpers/validate.helper` or Zod `.parse()` for validation
   - `@core/config/prisma` for database access

`Health` is a minimal reference module that uses every layer. `Auth` shows a
session-protected module: its route uses `requireAuth`, its controller maps the
session user through a DTO in the service layer. `Profile`, `Settings` and
`Sessions` are further references for validated writes, per-user upserts and
ownership-scoped deletion. `Applications` is a read-only module: it exposes
only `GET` routes and has no mutation endpoints. `Notes` is the first full
feature: strict validation, transactional writes, filtered pagination and
ownership enforced in the service layer.
