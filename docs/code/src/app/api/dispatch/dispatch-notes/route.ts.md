# src/app/api/dispatch/dispatch-notes/route.ts

> `/api/dispatch/dispatch-notes` — GET, POST

See [../README.md](../README.md) for this module's shared behaviour, and
[the API pattern](../../README.md) for the conventions every route follows.

## What it does

Operates on `dispatchNote`, `packingList`, `salesOrder`.

- **GET** — Read
- **POST** — Create

## How it works

- Gated by `checkAccess("dispatchNote", "read")`, `checkAccess("dispatchNote", "write")`. **Authentication only** — role enforcement is disabled app-wide.
- Company-scoped with `companyFilter(companyId)`.
- Allocates a document number with `generateDocumentNumber()` (per company, per financial year).
- Writes inside `$transaction`. Item updates follow the delete-and-recreate pattern, so **a field the caller omits is lost**.
- Writes an audit row. Audit failures are swallowed and never block the operation.

## Gotchas

- Errors return `error.message`, so thrown text reaches the user's toast.

## Company isolation

POST checks, before any write: `warehouseId` is the caller's company's (`firstForeignRef`), `dispatchAddressId` belongs to one of the company's customers (addresses have no `companyId`), and the packing list and sales order are loaded with `ownedWhere`. Each miss is 404. Stock rows are re-read with `ownedWhere` inside the transaction. Not scoped: `transporterId`, because `TransporterMaster` has no `companyId` column (schema change needed).

## Related

- `src/lib/rbac.ts`, `src/lib/prisma.ts`
- `src/lib/document-numbering.ts`
- [Module overview](../README.md)

## Change (2026-10-22, frontend and API follow-up)

The list GET takes `pageSize` (default and cap 500) via `takeFrom`. Callers that pass no pageSize get the first 500 rows.
