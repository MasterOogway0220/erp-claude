# src/app/api/warehouse/intimation/[id]/details/[detailId]/route.ts

> `/api/warehouse/intimation/[id]/details/[detailId]` — PATCH, DELETE

See [../../../../README.md](../../../../README.md) for this module's shared behaviour, and
[the API pattern](../../../../../README.md) for the conventions every route follows.

## What it does

Operates on `warehouseItemDetail`, `warehouseIntimationItem`, `warehouseIntimation`, `alert`.

- **PATCH** — Partial update / status change
- **DELETE** — Delete

## How it works

- Gated by `checkAccess("warehouseIntimation", "write")`. **Authentication only** — role enforcement is disabled app-wide.
- **Not company-scoped.** Either catalogue data (deliberately global) or scoped via a parent record — verify which before changing.

## Gotchas

- `params` is a `Promise` (Next.js 16) and must be awaited.
- Confirm the company-scoping story before reusing this as a template.
- Errors return `error.message`, so thrown text reaches the user's toast.

## Company isolation

PATCH and DELETE find the detail only through its item's intimation in the URL and that intimation's company (`warehouseIntimationItem: { warehouseIntimationId: id, warehouseIntimation: ownedRelation(companyId) }`); otherwise 404. PATCH also rejects a body `inventoryStockId` that is not the caller's company's stock (404).

## Related

- `src/lib/rbac.ts`, `src/lib/prisma.ts`
- [Module overview](../../../../README.md)
