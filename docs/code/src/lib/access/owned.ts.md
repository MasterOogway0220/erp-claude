# src/lib/access/owned.ts

> Load a record by id only if it belongs to the caller's company.

## Why this exists
The ERP is sold to many companies that share one database. An audit on
2026-12-05 found about 45 API handlers that looked records up by id alone
(`findUnique({ where: { id } })`), so a user of company B could read, edit,
email or delete company A's records by changing an id. This file is the
standard way to write those lookups so the safe form is also the short one.

## What it does
- `ownedWhere(id, companyId)`: `{ id, companyId }` for models with their own `companyId`.
- `ownedRelation(companyId)`: `{ companyId }` to nest under a parent relation for child models (items, results, addresses) that have none.
- `notFound(label)`: a 404 response. 404 rather than 403, so another company's id is never confirmed to exist.
- `firstForeignRef(companyId, checks)`: verifies every foreign id in a request body (customerId, vendorId, quotationId...) belongs to the caller's company; returns the first offending label.

## How it works
All of them use `NO_COMPANY` from `rbac.ts` when there is no company, so they match nothing (fail closed), like `companyFilter`.

## Gotchas and constraints
- Use `findFirst` with these, not `findUnique` (`findUnique` accepts extra filters only in recent Prisma, and `findFirst` reads plainly).
- Update or delete only after an owned lookup succeeded, or use `updateMany`/`deleteMany` with the owned where and check `count`.
- Shared catalog masters (products, sizes, lengths, dimensional standards, UOM, tax) are global by design and do not use this.

## Related
`src/lib/rbac.ts` (`companyFilter`, `NO_COMPANY`), `owned.test.ts`, `docs/specs/platform-admin.md` Phase 4.
