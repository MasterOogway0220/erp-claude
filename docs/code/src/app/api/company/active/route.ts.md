# src/app/api/company/active/route.ts

> GET `/api/company/active`: the caller's company for the workspace chrome.

## What it does
`{ company: { id, companyName, companyLogoUrl, brandColor, modules } }`, or
`{ company: null }` without a company. For the super admin, the company opened
from the console. Uses `checkAuth()` (no module gate).

## How it works
Reads with `realPrisma`: plan and branding belong to the customer's account,
and the sandbox copy lags a schema change until the nightly refresh.

## Related
`src/hooks/use-active-company.ts`, `src/lib/platform/modules.ts`.

## ownCatalog
Also returns `ownCatalog`, which master pages use to decide whether to show Excel import.
