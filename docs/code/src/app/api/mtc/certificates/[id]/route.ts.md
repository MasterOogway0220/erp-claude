# src/app/api/mtc/certificates/[id]/route.ts

> `/api/mtc/certificates/[id]` — GET, PATCH

See [../../README.md](../../README.md) for this module's shared behaviour, and
[the API pattern](../../../README.md) for the conventions every route follows.

## What it does

Operates on `mTCCertificate`.

- **GET** — Read
- **PATCH** — Partial update / status change

## How it works

- Gated by `checkAccess("mtc", "read")`, `checkAccess("mtc", "write")`. **Authentication only** — role enforcement is disabled app-wide.
- Company-scoped with `companyFilter(companyId)`.
- Writes inside `$transaction`. Item updates follow the delete-and-recreate pattern, so **a field the caller omits is lost**.
- Writes an audit row. Audit failures are swallowed and never block the operation.

## Gotchas

- `params` is a `Promise` (Next.js 16) and must be awaited.
- Errors return `error.message`, so thrown text reaches the user's toast.

## Company isolation

PATCH loads the certificate with `companyFilter(companyId)`, then checks every child id in the body against that certificate before the transaction: item ids by `certificateId`, chemical / mechanical / impact result ids by `certificateItem.certificateId`. One id outside the certificate answers 404 (`Certificate item` / `Chemical result` / `Mechanical result` / `Impact result` not found) and nothing is written. Without this, a caller could rewrite another company's test results through their own certificate (a falsified MTC, the mill test certificate a buyer relies on). Covered by `src/lib/access/route-isolation-ops.test.ts`.

## Related

- `src/lib/rbac.ts`, `src/lib/prisma.ts`
- [Module overview](../../README.md)
