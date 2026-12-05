# src/app/api/quality/inspection-offers/[id]/route.ts

> `/api/quality/inspection-offers/[id]` — GET, PATCH

See [../../README.md](../../README.md) for this module's shared behaviour, and
[the API pattern](../../../README.md) for the conventions every route follows.

## What it does

Operates on `inspectionOffer`.

- **GET** — Read
- **PATCH** — Partial update / status change

## How it works

- Gated by `checkAccess("inspectionOffer", "read")`, `checkAccess("inspectionOffer", "write")`. **Authentication only** — role enforcement is disabled app-wide.
- **Not company-scoped.** Either catalogue data (deliberately global) or scoped via a parent record — verify which before changing.
- Writes an audit row. Audit failures are swallowed and never block the operation.

## Gotchas

- `params` is a `Promise` (Next.js 16) and must be awaited.
- Confirm the company-scoping story before reusing this as a template.
- Errors return `error.message`, so thrown text reaches the user's toast.

## Company isolation

GET and PATCH load the offer with `ownedWhere(id, companyId)` and answer 404 for another company's offer. PATCH also checks a body `tpiAgencyId` (TPI = third-party inspection agency) is one of the caller's company's agencies (`InspectionAgencyMaster.companyId`) via `firstForeignRef`; otherwise 404 `TPI agency not found`.

## Related

- `src/lib/rbac.ts`, `src/lib/prisma.ts`
- [Module overview](../../README.md)
