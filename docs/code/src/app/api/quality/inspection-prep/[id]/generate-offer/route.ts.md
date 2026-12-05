# src/app/api/quality/inspection-prep/[id]/generate-offer/route.ts

> `/api/quality/inspection-prep/[id]/generate-offer` — POST

See [../../../README.md](../../../README.md) for this module's shared behaviour, and
[the API pattern](../../../../README.md) for the conventions every route follows.

## What it does

Operates on `inspectionPrep`.

- **POST** — Create

## How it works

- Gated by `checkAccess("inspectionOffer", "write")`. **Authentication only** — role enforcement is disabled app-wide.
- **Not company-scoped.** Either catalogue data (deliberately global) or scoped via a parent record — verify which before changing.
- Allocates a document number with `generateDocumentNumber()` (per company, per financial year).
- Writes inside `$transaction`. Item updates follow the delete-and-recreate pattern, so **a field the caller omits is lost**.
- Writes an audit row. Audit failures are swallowed and never block the operation.

## Gotchas

- `params` is a `Promise` (Next.js 16) and must be awaited.
- Confirm the company-scoping story before reusing this as a template.
- Errors return `error.message`, so thrown text reaches the user's toast.

## Company isolation

The prep is loaded with `ownedWhere(id, companyId)` (404 otherwise). Body `customerId` and `tpiAgencyId` must be the caller's company's (`firstForeignRef`, 404 `Customer` / `TPI agency not found`). Every `heats[].heatId` must be a heat entry of this prep's items, else 404 `Heat entry not found`. All checks run before the offer is created or the prep's status flips.

## Related

- `src/lib/rbac.ts`, `src/lib/prisma.ts`
- `src/lib/document-numbering.ts`
- [Module overview](../../../README.md)
