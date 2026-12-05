# src/app/api/quality/mtc/[id]/route.ts

> `/api/quality/mtc/[id]` — PATCH

See [../../README.md](../../README.md) for this module's shared behaviour, and
[the API pattern](../../../README.md) for the conventions every route follows.

## What it does

Operates on `mTCDocument`.

- **PATCH** — Partial update / status change

## How it works

- Gated by `checkAccess("mtc", "write")`. **Authentication only** — role enforcement is disabled app-wide.
- **Not company-scoped.** Either catalogue data (deliberately global) or scoped via a parent record — verify which before changing.
- Writes an audit row. Audit failures are swallowed and never block the operation.

## Gotchas

- `params` is a `Promise` (Next.js 16) and must be awaited.
- Confirm the company-scoping story before reusing this as a template.
- Errors return `error.message`, so thrown text reaches the user's toast.

## Company isolation

`MTCDocument` has no `companyId`. PATCH finds the document only when its linked purchase order, GRN or inventory stock row belongs to the caller's company (`OR` over the three relations); otherwise 404, before the verification status or file path is changed. A document linked to none of the three is refused (fail closed). The list/create route `src/app/api/quality/mtc/route.ts` is not scoped by this change.

## Related

- `src/lib/rbac.ts`, `src/lib/prisma.ts`
- [Module overview](../../README.md)
