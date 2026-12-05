# src/app/api/inventory/stock/[id]/route.ts

> `/api/inventory/stock/[id]` — GET, PATCH

See [../../README.md](../../README.md) for this module's shared behaviour, and
[the API pattern](../../../README.md) for the conventions every route follows.

## What it does

Operates on `inventoryStock`, `nCR`.

- **GET** — Read
- **PATCH** — Partial update / status change

## How it works

- Gated by `checkAccess("inventory", "read")`, `checkAccess("inventory", "write")`. **Authentication only** — role enforcement is disabled app-wide.
- Company-scoped with `companyFilter(companyId)`.
- Allocates a document number with `generateDocumentNumber()` (per company, per financial year).
- Writes inside `$transaction`. Item updates follow the delete-and-recreate pattern, so **a field the caller omits is lost**.
- Writes an audit row. Audit failures are swallowed and never block the operation.

## Gotchas

- `params` is a `Promise` (Next.js 16) and must be awaited.
- Errors return `error.message`, so thrown text reaches the user's toast.

## Change (Nov 2026)

GET also returns `warehouseLocation` (rack, bay, shelf, and the warehouse's
code and name). The stock page shows the warehouse from it.

## Company isolation

PATCH, on both the partial-accept path and the plain status path, loads the stock with `ownedWhere(id, companyId)` and answers 404 for another company's, before any update, split or NCR is created. GET was already scoped. Note: NCRs created here still carry no `companyId` (unchanged). Covered by `src/lib/access/route-isolation-ops.test.ts`.

## Related

- `src/lib/rbac.ts`, `src/lib/prisma.ts`
- `src/lib/document-numbering.ts`
- [Module overview](../../README.md)
