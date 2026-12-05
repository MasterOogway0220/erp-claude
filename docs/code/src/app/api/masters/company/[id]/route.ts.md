# src/app/api/masters/company/[id]/route.ts

> `/api/masters/company/[id]` — GET, PATCH, DELETE

See [../../README.md](../../README.md) for this module's shared behaviour, and
[the API pattern](../../../README.md) for the conventions every route follows.

## What it does

Operates on `companyMaster`.

- **GET** — Read
- **PATCH** — Partial update / status change
- **DELETE** — Delete

## How it works

- Gated by `checkAccess("admin", "delete")`, `checkAccess("admin", "read")`, `checkAccess("admin", "write")`. **Authentication only** — role enforcement is disabled app-wide.
- **Not company-scoped.** Either catalogue data (deliberately global) or scoped via a parent record — verify which before changing.
- Writes an audit row. Audit failures are swallowed and never block the operation.

## Gotchas

- `params` is a `Promise` (Next.js 16) and must be awaited.
- Confirm the company-scoping story before reusing this as a template.
- Errors return `error.message`, so thrown text reaches the user's toast.

## Ownership and brand colour (since 2026-12-05)
DELETE is SUPER_ADMIN only (403 for everyone else). GET, PATCH and DELETE also check `ownsCompany`: only the company's own users
(or the super admin) may act on it; anyone else gets 404. Before, any signed-in
user could read, edit or delete another customer's company by id.
PATCH accepts `brandColor` ("#rrggbb", or empty to clear). Plan fields
(status, trial, user limit, modules) are not editable here; only the platform
console changes them.

## Related

- `src/lib/rbac.ts`, `src/lib/prisma.ts`
- [Module overview](../../README.md)
