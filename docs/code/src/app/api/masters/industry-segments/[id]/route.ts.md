# src/app/api/masters/industry-segments/[id]/route.ts

> `/api/masters/industry-segments/[id]` — PATCH, DELETE

See [../../README.md](../../README.md) for this module's shared behaviour, and
[the API pattern](../../../README.md) for the conventions every route follows.

## What it does

Operates on `industrySegmentMaster`.

- **PATCH** — Partial update / status change
- **DELETE** — Delete

## How it works

- Gated by `checkAccess("masters", "write")`. **Authentication only** — role enforcement is disabled app-wide.
- Writes an audit row. Audit failures are swallowed and never block the operation.

## Gotchas

- `params` is a `Promise` (Next.js 16) and must be awaited.
- Errors return `error.message`, so thrown text reaches the user's toast.

## Company isolation

`IndustrySegmentMaster` has its own `companyId`. PATCH and DELETE load the row with `ownedWhere(id, companyId)` and answer 404 for another company's row before the write. Foreign ids get 404, never 403, so another company's ids are not confirmed. Helpers: `src/lib/access/owned.ts`.

## Related

- `src/lib/rbac.ts`, `src/lib/prisma.ts`
- [Module overview](../../README.md)
