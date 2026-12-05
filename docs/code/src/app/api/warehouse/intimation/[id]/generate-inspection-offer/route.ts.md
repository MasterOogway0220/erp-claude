# src/app/api/warehouse/intimation/[id]/generate-inspection-offer/route.ts

> `/api/warehouse/intimation/[id]/generate-inspection-offer` — POST

See [../../../README.md](../../../README.md) for this module's shared behaviour, and
[the API pattern](../../../../README.md) for the conventions every route follows.

## What it does

Operates on `warehouseIntimation`, `inspectionOffer`, `inspectionOfferItem`, `alert`.

- **POST** — Create

## How it works

- Gated by `checkAccess("inspectionOffer", "write")`. **Authentication only** — role enforcement is disabled app-wide.
- **Not company-scoped.** Either catalogue data (deliberately global) or scoped via a parent record — verify which before changing.
- Allocates a document number with `generateDocumentNumber()` (per company, per financial year).
- Writes an audit row. Audit failures are swallowed and never block the operation.

## Gotchas

- `params` is a `Promise` (Next.js 16) and must be awaited.
- Confirm the company-scoping story before reusing this as a template.
- Errors return `error.message`, so thrown text reaches the user's toast.

## Company isolation

The intimation is loaded with `ownedWhere(id, companyId)` (404 otherwise). With `addToExisting`, the target inspection offer must also be the caller's company's (`ownedWhere`), else 404 `Existing inspection offer not found` and nothing is appended. Previously items could be appended to any company's offer.

## Related

- `src/lib/rbac.ts`, `src/lib/prisma.ts`
- `src/lib/document-numbering.ts`
- [Module overview](../../../README.md)
