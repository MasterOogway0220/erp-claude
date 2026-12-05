# src/app/api/sales-orders/[id]/generate-pr/route.ts

> `/api/sales-orders/[id]/generate-pr` — GET, POST

See [../../README.md](../../README.md) for this module's shared behaviour, and
[the API pattern](../../../README.md) for the conventions every route follows.

## What it does

Delegates to `src/lib/business-logic/auto-pr-generation.ts`; reads Prisma only for the company ownership check.

- **GET** — Read
- **POST** — Create

## How it works

- Gated by `checkAccess("purchase_requisition", "read")`, `checkAccess("purchase_requisition", "write")`. **Authentication only** — role enforcement is disabled app-wide.

## Gotchas

- `params` is a `Promise` (Next.js 16) and must be awaited.
- Errors return `error.message`, so thrown text reaches the user's toast.

## Company isolation

Both handlers check the SO is the caller's company's (`prisma.salesOrder.count`
with `ownedWhere`, 404 otherwise) and then pass `companyId` to
`analyzeSalesOrderShortfall` / `handleAutoGeneratePR`, which scope the SO
lookup and the available-stock sum to the company and create the PR under it.

## Related

- `src/lib/rbac.ts`, `src/lib/prisma.ts`
- [Module overview](../../README.md)
