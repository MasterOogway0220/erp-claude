# src/app/api/purchase/supplier-quotations/[id]/route.ts

> `/api/purchase/supplier-quotations/[id]` — GET, PATCH

See [../../README.md](../../README.md) for this module's shared behaviour, and
[the API pattern](../../../README.md) for the conventions every route follows.

## What it does

Operates on `supplierQuotation`.

- **GET** — Read
- **PATCH** — Partial update / status change

## How it works

- Gated by `checkAccess("supplierQuotation", "read")`, `checkAccess("supplierQuotation", "write")`. **Authentication only** — role enforcement is disabled app-wide.
- Writes an audit row. Audit failures are swallowed and never block the operation.

## Gotchas

- `params` is a `Promise` (Next.js 16) and must be awaited.
- Errors return `error.message`, so thrown text reaches the user's toast.

## Company isolation

GET and PATCH load the supplier quotation with `ownedWhere(id, companyId)` (404 otherwise). PATCH also checks a body `rfqId` belongs to the caller's company via `firstForeignRef` (404 "RFQ not found"). Foreign ids get 404, never 403, so another company's ids are not confirmed. Helpers: `src/lib/access/owned.ts`.

## Related

- `src/lib/rbac.ts`, `src/lib/prisma.ts`
- [Module overview](../../README.md)
