# src/app/api/upload/route.ts

> `/api/upload` — POST

See [README.md](README.md) for this module's shared behaviour, and
[the API pattern](../README.md) for the conventions every route follows.

## What it does

No direct Prisma access — delegates or computes.

- **POST** — Create

## How it works

- Gated by `checkAuth()` — session required, no module check.
- Stores uploads with `storeFile()` — into the database, not the filesystem.

## Gotchas

- Errors return `error.message`, so thrown text reaches the user's toast.

## Company isolation

The stored file is stamped with the active `companyId` returned by `checkAuth()` instead of `session.user.companyId`. For ordinary users these are the same; for a super admin working inside a company the session value is null, which made `/api/files/[id]` refuse the file to that company's users. The read side (`file.companyId !== companyId`, super admin bypass) is unchanged. Foreign ids get 404, never 403, so another company's ids are not confirmed. Helpers: `src/lib/access/owned.ts`.

## Related

- `src/lib/rbac.ts`, `src/lib/prisma.ts`
- `src/lib/storage/files.ts`
- [Module overview](README.md)
