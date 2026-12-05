# src/app/api/quality/requirements/[id]/route.ts

> `/api/quality/requirements/[id]` — GET, PATCH, DELETE

See [../../README.md](../../README.md) for this module's shared behaviour, and
[the API pattern](../../../README.md) for the conventions every route follows.

## What it does

Operates on `qualityRequirement`, `inspectionAgencyMaster`.

- **GET** — Read
- **PATCH** — Partial update / status change
- **DELETE** — Delete

## How it works

- Gated by `checkAccess("qualityRequirement", "delete")`, `checkAccess("qualityRequirement", "read")`, `checkAccess("qualityRequirement", "write")`. **Authentication only** — role enforcement is disabled app-wide.
- **Not company-scoped.** Either catalogue data (deliberately global) or scoped via a parent record — verify which before changing.
- Writes an audit row. Audit failures are swallowed and never block the operation.

## Gotchas

- `params` is a `Promise` (Next.js 16) and must be awaited.
- Confirm the company-scoping story before reusing this as a template.
- Errors return `error.message`, so thrown text reaches the user's toast.

## Company isolation

GET, PATCH and DELETE load the requirement with `ownedWhere(id, companyId)` and answer 404 for another company's. PATCH checks a body `tpiAgencyId` is the caller's company's agency via `firstForeignRef`; an unknown or foreign agency is now 404 `TPI agency not found` (was 400 `Selected TPI agency not found`).

## Related

- `src/lib/rbac.ts`, `src/lib/prisma.ts`
- [Module overview](../../README.md)
