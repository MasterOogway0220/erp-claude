# src/app/api/warehouse/intimation/[id]/route.ts

> `/api/warehouse/intimation/[id]` — GET, PUT

See [../../README.md](../../README.md) for this module's shared behaviour, and
[the API pattern](../../../README.md) for the conventions every route follows.

## What it does

Operates on `warehouseIntimation`, `warehouseIntimationItem`.

- **GET** — Read
- **PUT** — Replace

## How it works

- Gated by `checkAccess("warehouseIntimation", "read")`, `checkAccess("warehouseIntimation", "write")`. **Authentication only** — role enforcement is disabled app-wide.
- **Not company-scoped.** Either catalogue data (deliberately global) or scoped via a parent record — verify which before changing.
- Writes an audit row. Audit failures are swallowed and never block the operation.

## Gotchas

- `params` is a `Promise` (Next.js 16) and must be awaited.
- Confirm the company-scoping story before reusing this as a template.
- Errors return `error.message`, so thrown text reaches the user's toast.

## Company isolation

GET and PUT load the intimation (MPR) with `ownedWhere(id, companyId)`; another company's is 404. PUT also refuses with 404, before any write: an `items[].id` that is not an item of this intimation, a `warehouseId`, `assignedToId` (user) or `items[].inventoryStockId` that is not the caller's company's.

## Related

- `src/lib/rbac.ts`, `src/lib/prisma.ts`
- [Module overview](../../README.md)
