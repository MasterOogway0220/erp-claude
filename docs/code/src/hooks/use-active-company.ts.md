# src/hooks/use-active-company.ts

> `useActiveCompany()`: the workspace's company (name, logo, brand colour, plan modules).

## What it does
One cached read of `/api/company/active` (5-minute stale time), keyed by user
id. Returns `{ company, isLoading }`; `company.modules` is null when unrestricted.

## Gotchas and constraints
The key does not include the company. When the super admin switches company,
the switchers do a full page load, which starts a fresh cache. Keep it that way.

## Related
`src/components/layout/sidebar.tsx`, `src/components/layout/company-brand.tsx`, company edit page (invalidates `["active-company"]` after save).

## ownCatalog
`ActiveCompany.ownCatalog`: true when the company keeps its own catalog masters.
