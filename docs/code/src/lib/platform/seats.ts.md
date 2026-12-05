# src/lib/platform/seats.ts

> `seatLimitError(companyId)`: is there room for one more active user in this company's plan?

## Why this exists
The operator sells a user limit per company (`CompanyMaster.maxUsers`). Every
path that creates a login or switches one back on must respect it.

## What it does
Returns null when allowed (no company, no limit, or under the limit),
otherwise a message for a 403. Counts active, non-sandbox users.

## How it works
Two `realPrisma` reads: the limit and the count. Real tables even in a sandbox request, because the limit belongs to the customer's account.

## Gotchas and constraints
Not transactional. Two creates racing for the last seat can both pass. Fine for a soft limit.
Callers: `POST /api/admin/users`, `PATCH /api/admin/users/:id` (re-activation), `POST /api/masters/employees`, `POST /api/admin/seed-company-admin`.

## Related
`src/lib/platform/modules.ts`, `src/app/api/superadmin/companies/[id]/plan/route.ts`.
