# src/app/(platform)/: the super admin console

`(platform)` is a Next.js route group: it does not appear in URLs. Its pages
live under `/superadmin`. They replace the old single company-picker page that
sat inside the tenant `(dashboard)` layout.

**Who uses it:** the SaaS operator (`SUPER_ADMIN`), never a customer.

| URL | Page | Purpose |
|---|---|---|
| `/superadmin` | [overview](./superadmin/page.tsx.md) | Platform totals, recently active and gone-quiet companies |
| `/superadmin/companies` | [list](./superadmin/companies/page.tsx.md) | Search customers, usage per company, Open dashboard |
| `/superadmin/companies/new` | [new](./superadmin/companies/new/page.tsx.md) | Onboard a customer and their first admin |
| `/superadmin/companies/:id` | [detail](./superadmin/companies/[id]/page.tsx.md) | Usage, 6-month trend, users, activity, edit details |

`/superadmin/login` lives in the `(auth)` group and is unchanged.

## Access
- `src/middleware.ts` requires a session for `/superadmin/*`, and sends a
  super admin with no active company here from any tenant URL.
- [`layout.tsx`](./layout.tsx.md) checks the role on the server.
- Every API call goes through `requireSuperAdmin()`.

## Related
[API](../api/superadmin/README.md) · [lib](../../lib/platform/README.md) · [components](../../components/platform/README.md)
