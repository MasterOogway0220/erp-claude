# src/app/api/po-acceptance/[id]/finalize/route.ts

> `/api/po-acceptance/[id]/finalize` — POST

See [../../README.md](../../README.md) for this module's shared behaviour, and
[the API pattern](../../../README.md) for the conventions every route follows.

## What it does

Operates on `pOAcceptance`, `clientPurchaseOrder`.

- **POST** — Create

## How it works

- Gated by `checkAccess("poAcceptance", "write")`. **Authentication only** — role enforcement is disabled app-wide.
- **Not company-scoped.** Either catalogue data (deliberately global) or scoped via a parent record — verify which before changing.
- Raises an `Alert` for a role. Also non-blocking.

## Gotchas

- `params` is a `Promise` (Next.js 16) and must be awaited.
- Confirm the company-scoping story before reusing this as a template.
- Errors return `error.message`, so thrown text reaches the user's toast.

## Company isolation

Before anything is written the acceptance must be the caller's company's
(`count` with `ownedWhere`, 404 otherwise): a foreign id is not issued, its CPO
is not advanced, and no QC/stores alerts are raised.

## Related

- `src/lib/rbac.ts`, `src/lib/prisma.ts`
- [Module overview](../../README.md)
