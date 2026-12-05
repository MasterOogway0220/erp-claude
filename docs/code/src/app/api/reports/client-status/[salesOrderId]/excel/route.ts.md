# src/app/api/reports/client-status/[salesOrderId]/excel/route.ts

> `/api/reports/client-status/[salesOrderId]/excel` — GET

See [../../../README.md](../../../README.md) for this module's shared behaviour, and
[the API pattern](../../../../README.md) for the conventions every route follows.

## What it does

No direct Prisma access — delegates or computes.

- **GET** — Read

## How it works

- Gated by `checkAccess("salesOrder", "read")`. **Authentication only** — role enforcement is disabled app-wide.

## Gotchas

- `params` is a `Promise` (Next.js 16) and must be awaited.
- Errors return `error.message`, so thrown text reaches the user's toast.

## Company isolation

Relies on the data route's company check: it fetches
`/api/reports/client-status/<id>` with the user's cookie and returns that
route's 404 unchanged. The id is `encodeURIComponent`-ed so an id containing
`/` or `..` cannot point the cookie-bearing fetch at another route.

## Related

- `src/lib/rbac.ts`, `src/lib/prisma.ts`
- [Module overview](../../../README.md)
