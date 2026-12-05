# src/app/api/masters/customers/[id]/dispatch-addresses/route.ts

> `/api/masters/customers/[id]/dispatch-addresses` — GET, POST

See [../../../README.md](../../../README.md) for this module's shared behaviour, and
[the API pattern](../../../../README.md) for the conventions every route follows.

## What it does

Operates on `customerDispatchAddress`.

- **GET** — Read
- **POST** — Create

## How it works

- Gated by `checkAccess("masters", "read")`, `checkAccess("masters", "write")`. **Authentication only** — role enforcement is disabled app-wide.
- Writes an audit row. Audit failures are swallowed and never block the operation.

## Gotchas

- `params` is a `Promise` (Next.js 16) and must be awaited.
- Errors return `error.message`, so thrown text reaches the user's toast.

## Company isolation

Dispatch addresses have no `companyId`; they belong to the company through their customer. GET and POST first load the customer with `ownedWhere(id, companyId)` and answer 404 for another company's customer, so its addresses can neither be listed nor added to (and its default flag is not cleared). Foreign ids get 404, never 403, so another company's ids are not confirmed. Helpers: `src/lib/access/owned.ts`.

## Related

- `src/lib/rbac.ts`, `src/lib/prisma.ts`
- [Module overview](../../../README.md)
