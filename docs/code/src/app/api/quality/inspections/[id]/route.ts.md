# src/app/api/quality/inspections/[id]/route.ts

> `/api/quality/inspections/[id]` — GET, PATCH

See [../../README.md](../../README.md) for this module's shared behaviour, and
[the API pattern](../../../README.md) for the conventions every route follows.

## What it does

Operates on `inspection`.

- **GET** — Read
- **PATCH** — Partial update / status change

## How it works

- Gated by `checkAccess("inspection", "read")`, `checkAccess("inspection", "write")`. **Authentication only** — role enforcement is disabled app-wide.
- Company-scoped with `companyFilter(companyId)`.
- Writes inside `$transaction`. Item updates follow the delete-and-recreate pattern, so **a field the caller omits is lost**.
- Writes an audit row. Audit failures are swallowed and never block the operation.

## Gotchas

- `params` is a `Promise` (Next.js 16) and must be awaited.
- Errors return `error.message`, so thrown text reaches the user's toast.

## Company isolation

PATCH loads the inspection with `ownedWhere(id, companyId)` and answers 404 for another company's, before parameters are replaced or the linked stock's status changes (the stock id comes from the scoped inspection row). A body `tpiAgencyId` must be the caller's company's agency (404 otherwise).

## Related

- `src/lib/rbac.ts`, `src/lib/prisma.ts`
- [Module overview](../../README.md)
