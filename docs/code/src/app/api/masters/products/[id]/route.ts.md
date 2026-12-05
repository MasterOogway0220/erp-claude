# src/app/api/masters/products/[id]/route.ts

> `/api/masters/products/[id]` — GET, PATCH, DELETE

See [../../README.md](../../README.md) for this module's shared behaviour, and
[the API pattern](../../../README.md) for the conventions every route follows.

## What it does

Operates on `productSpecMaster`, `quotationItem`, `salesOrderItem`, `pOItem`.

- **GET** — Read
- **PATCH** — Partial update / status change
- **DELETE** — Delete

## How it works

- Gated by `checkAccess("masters", "delete")`, `checkAccess("masters", "read")`, `checkAccess("masters", "write")`. **Authentication only** — role enforcement is disabled app-wide.
- **Not company-scoped.** Either catalogue data (deliberately global) or scoped via a parent record — verify which before changing.
- Writes an audit row. Audit failures are swallowed and never block the operation.

## Gotchas

- `params` is a `Promise` (Next.js 16) and must be awaited.
- Confirm the company-scoping story before reusing this as a template.
- Errors return `error.message`, so thrown text reaches the user's toast.

## Related

- `src/lib/rbac.ts`, `src/lib/prisma.ts`
- [Module overview](../../README.md)

## Per-company catalog (2026-12-05)
Reads, updates and deletes go through `src/lib/masters/catalog-scope.ts`: a company with its own catalog sees and changes only its own rows (another catalog's id is a 404); the shared catalog (NPipe) sees what it always did. Duplicates are checked within the visible catalog, so the shared catalog refuses the same duplicates as before.
