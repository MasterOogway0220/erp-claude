# src/lib/platform/: the SaaS operator layer

The ERP is sold as a hosted product to many companies. One company row
(`CompanyMaster`) is one customer, or "tenant". Normal users only ever see
their own company. The **platform operator** (role `SUPER_ADMIN`) sees all of
them, from the console at `/superadmin`.

This folder holds the server-side pieces of that console. Everything here
reads **across** companies on purpose, so it must only run behind
[`guard.ts`](./guard.ts.md).

- [`guard.ts`](./guard.ts.md): `requireSuperAdmin()`, the gate for every `/api/superadmin/*` route.
- [`stats.ts`](./stats.ts.md): per-company usage numbers (users, quotations, orders, invoice value, last activity).
- [`schemas.ts`](./schemas.ts.md): zod contracts for creating and editing a company.

Tests: `src/lib/platform/platform.test.ts` (guard and schemas).

## Relationship to the tenant side

The tenant admin panel (`/admin`) and every module page are untouched by this
layer. The only shared touch point is `/api/company/switch`, which the console's
"Open dashboard" button calls to enter a company's workspace.
