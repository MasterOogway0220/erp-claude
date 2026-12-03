# src/app/api/masters/inspection-agencies/[id]/route.ts

> `/api/masters/inspection-agencies/[id]` — PATCH, DELETE

See [../../README.md](../../README.md) for this module's shared behaviour, and
[the API pattern](../../../README.md) for the conventions every route follows.

## What it does

Operates on `inspectionAgencyMaster`.

- **PATCH** — Partial update / status change
- **DELETE** — Delete, only if no record uses the agency (400 otherwise)

## How it works

- Gated by `checkAccess("masters", "delete")`, `checkAccess("masters", "write")`. **Authentication only** — role enforcement is disabled app-wide.
- Company-scoped with `companyFilter(companyId)`.
- Writes an audit row. Audit failures are swallowed and never block the operation.

## Gotchas

- `params` is a `Promise` (Next.js 16) and must be awaited.
- Every relation to this agency is optional, so Prisma's default `onDelete` is
  `SetNull`: a plain delete would silently blank the TPI agency on existing
  sales orders, inspections, offers, lab letters and order-processing items.
  DELETE therefore counts those relations first and refuses if any is non-zero.
  Add a new relation to the model → add it to that `_count` too.
- Errors return `error.message`, so thrown text reaches the user's toast.

## Related

- `src/lib/rbac.ts`, `src/lib/prisma.ts`
- [Module overview](../../README.md)
