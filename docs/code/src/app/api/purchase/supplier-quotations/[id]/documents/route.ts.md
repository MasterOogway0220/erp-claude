# src/app/api/purchase/supplier-quotations/[id]/documents/route.ts

> `/api/purchase/supplier-quotations/[id]/documents` — GET, POST

See [../../../README.md](../../../README.md) for this module's shared behaviour, and
[the API pattern](../../../../README.md) for the conventions every route follows.

## What it does

Operates on `supplierQuotationDocument`, `supplierQuotation`.

- **GET** — Read
- **POST** — Create

## How it works

- Gated by `checkAccess("supplierQuotation", "read")`, `checkAccess("supplierQuotation", "write")`. **Authentication only** — role enforcement is disabled app-wide.
- Stores uploads with `storeFile()` — into the database, not the filesystem.

## Gotchas

- `params` is a `Promise` (Next.js 16) and must be awaited.
- Errors return `error.message`, so thrown text reaches the user's toast.

## Company isolation

GET lists documents only when the parent quotation is the caller's (`supplierQuotation: ownedRelation(companyId)`); POST loads the quotation with `ownedWhere` and answers 404 before storing anything. The stored file is stamped with the active `companyId` from `checkAccess` (not `session.user.companyId`, which is null for a super admin working inside a company), matching the check in `/api/files/[id]`. Foreign ids get 404, never 403, so another company's ids are not confirmed. Helpers: `src/lib/access/owned.ts`.

## Related

- `src/lib/rbac.ts`, `src/lib/prisma.ts`
- `src/lib/storage/files.ts`
- [Module overview](../../../README.md)
