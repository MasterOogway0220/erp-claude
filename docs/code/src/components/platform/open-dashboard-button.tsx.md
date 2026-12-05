# src/components/platform/open-dashboard-button.tsx

> "Open dashboard": enter a company's workspace as the operator.

## Why this exists
The operator supports customers by working inside their workspace: the same
dashboard, modules and data the customer's own staff see.

## What it does
POSTs `{ companyId }` to `/api/company/switch`, which sets the
`activeCompanyId` cookie (24h) and writes an audit row to that company's log.
Then it does `window.location.href = "/"`.

## How it works
A full page load, not `router.push`, so the React Query cache from the
console (or another company) cannot leak into the tenant screens.

## Gotchas and constraints
To leave, use "Switch Company" (the arrow icon) in the tenant sidebar, which
clears the cookie and returns to `/superadmin`.

## Related
`src/app/api/company/switch/route.ts`, `src/middleware.ts`, `src/lib/rbac.ts` (`getActiveCompanyId`).
