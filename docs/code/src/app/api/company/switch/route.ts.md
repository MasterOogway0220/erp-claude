# src/app/api/company/switch/route.ts

> `/api/company/switch`: the super admin enters or leaves a company's workspace.

See [../README.md](../README.md) for this module's shared behaviour.

## What it does
- **POST** `{ companyId }` (SUPER_ADMIN only): checks the company exists, writes
  an audit row (`tableName: "PlatformAccess"`, action `LOGIN`) **in that
  company**, and sets the `activeCompanyId` cookie (httpOnly, 24h).
  `{ companyId: null }` clears the cookie.
- **GET**: SUPER_ADMIN gets every company (id, name, city) for the topbar
  switcher; anyone else gets their own company.

## How it works
`getActiveCompanyId()` in `rbac.ts` reads the cookie for a SUPER_ADMIN, so
after a switch every tenant route scopes to that company.

## Gotchas and constraints
- The audit row means the customer's own audit log shows each time the platform
  operator opened their workspace. That is deliberate.
- Once inside, the operator has full write access. There is no read-only mode yet.

## Related
`src/components/platform/open-dashboard-button.tsx`, `src/middleware.ts`, `src/lib/rbac.ts`.

## Deleted companies
Both the list and the switch ignore companies with `deletedAt` set, so a
company removed from the console cannot be opened from the switcher.
