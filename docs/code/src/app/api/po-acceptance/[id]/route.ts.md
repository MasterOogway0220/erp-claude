# src/app/api/po-acceptance/[id]/route.ts

> `/api/po-acceptance/[id]` — GET, PUT, PATCH

See [../README.md](../README.md) for this module's shared behaviour, and
[the API pattern](../../README.md) for the conventions every route follows.

## What it does

Operates on `pOAcceptance`, `auditLog`, `clientPurchaseOrder`.

- **GET** — Read
- **PUT** — Replace
- **PATCH** — Partial update / status change

## How it works

- Gated by `checkAccess("poAcceptance", "read")`, `checkAccess("poAcceptance", "write")`. **Authentication only** — role enforcement is disabled app-wide.
- **Not company-scoped.** Either catalogue data (deliberately global) or scoped via a parent record — verify which before changing.
- The update accepts `otherChargesDescription` (what the "Others" charge is).

## Gotchas

- `params` is a `Promise` (Next.js 16) and must be awaited.
- Confirm the company-scoping story before reusing this as a template.
- Errors return `error.message`, so thrown text reaches the user's toast.

## Company isolation

GET, PUT and PATCH load the acceptance with `ownedWhere(id, companyId)` and
answer 404 otherwise, before the acceptance is updated and before the linked
Client P.O.'s status is advanced.

## Related

- `src/lib/rbac.ts`, `src/lib/prisma.ts`
- [Module overview](../README.md)
