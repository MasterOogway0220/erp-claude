# src/app/api/masters/material-codes/[id]/route.ts

> `/api/masters/material-codes/[id]` — GET, PATCH, DELETE

See [../../README.md](../../README.md) for this module's shared behaviour, and
[the API pattern](../../../README.md) for the conventions every route follows.

## What it does

Operates on `materialCodeMaster`, `quotationItem`.

- **GET** — Read
- **PATCH** — Partial update / status change
- **DELETE** — Delete

## How it works

- Gated by `checkAccess("masters", "delete")`, `checkAccess("masters", "read")`, `checkAccess("masters", "write")`. **Authentication only** — role enforcement is disabled app-wide.
- Writes an audit row. Audit failures are swallowed and never block the operation.

## Gotchas

- `params` is a `Promise` (Next.js 16) and must be awaited.
- Errors return `error.message`, so thrown text reaches the user's toast.

## Company isolation

`MaterialCodeMaster` has its own `companyId` (the list route already filters by it). GET, PATCH and DELETE load it with `ownedWhere(id, companyId)` and answer 404 otherwise. DELETE unlinks only quotation lines whose quotation is the caller's (`quotation: ownedRelation(companyId)`); the relation's default `SetNull` handles any stray rest. Foreign ids get 404, never 403, so another company's ids are not confirmed. Helpers: `src/lib/access/owned.ts`.

## Related

- `src/lib/rbac.ts`, `src/lib/prisma.ts`
- [Module overview](../../README.md)
