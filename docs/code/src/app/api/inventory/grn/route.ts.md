# src/app/api/inventory/grn/route.ts

> `/api/inventory/grn` — GET, POST

See [../README.md](../README.md) for this module's shared behaviour, and
[the API pattern](../../README.md) for the conventions every route follows.

## What it does

Operates on `goodsReceiptNote`, `purchaseOrder`.

- **GET** — Read
- **POST** — Create

## How it works

- Gated by `checkAccess("grn", "read")`, `checkAccess("grn", "write")`. **Authentication only** — role enforcement is disabled app-wide.
- Company-scoped with `companyFilter(companyId)`.
- Allocates a document number with `generateDocumentNumber()` (per company, per financial year).
- Writes inside `$transaction`. Item updates follow the delete-and-recreate pattern, so **a field the caller omits is lost**.
- Writes an audit row. Audit failures are swallowed and never block the operation.

## Gotchas

- Errors return `error.message`, so thrown text reaches the user's toast.

## Company isolation

POST checks, before the PO's traceability state is read and before anything is written: `poId` and `vendorId` belong to the caller's company (`firstForeignRef`), and every `items[].warehouseLocationId` belongs to one of the company's warehouses (locations have no `companyId`; checked through `warehouse`). Any miss is 404. The PO is then loaded with `ownedWhere`. This stops receiving goods against, and flipping the status of, another company's purchase order.

## Related

- `src/lib/rbac.ts`, `src/lib/prisma.ts`
- `src/lib/document-numbering.ts`
- [Module overview](../README.md)

## Security change (2026-10-22, follow-up)

The excess-receipt check now runs inside the transaction, after `SELECT ... FROM PurchaseOrder ... FOR UPDATE` on the PO row. Two receipts against the same PO are checked one after another. The warning behaviour is unchanged.

## Change (2026-10-22, frontend and API follow-up)

The list GET takes `pageSize` (default and cap 500) via `takeFrom`. Callers that pass no pageSize get the first 500 rows.
