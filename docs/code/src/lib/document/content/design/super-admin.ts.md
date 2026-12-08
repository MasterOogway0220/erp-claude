# src/lib/document/content/design/super-admin.ts

> Diagrams and dated change history for the Super Admin Console (SaaS) module page (`/document/modules/super-admin`).

## Why this exists
The module page opens with a high-level diagram, a low-level diagram and a timeline of how the module was built, so a developer can explain the module and its history to a client without reading code. See [the docs site README](../../README.md). The written explanation of the module itself is in [`content/modules/super-admin.ts`](../modules/super-admin.ts.md).

## What it does
Exports `design: ModuleDesign`:
- `hld`: 9 boxes (Platform operator, Console sign-in, Platform console, Super admin console, Customer companies, First administrator, Customer workspace, Company login link, Customer staff).
- `lld`: 11 boxes naming real routes, code and tables.
- `themes`: 14 named changes, oldest first; the first is the module's first build: "Company master and the all-companies role", "Company master overhaul", "Separate super admin login", "Company picker", "Tidier company forms", "Sign-in fixes", "Faster screens", "Security reviews", "The platform console", "Company plans and branding", "Keeping company data apart", "Own login link per company", "Own product catalog per company", "Delete a company".

## How it works
Plain data. Each theme lists 10-character commit hash prefixes from `data/history.json`; `module-timeline.ts` turns them into dated branches. Commits made after this file was written appear on the page as "Other changes, <month>" until someone adds them to a theme here.

## Gotchas and constraints
- The low-level boxes name real files and functions; when one of these is renamed or removed, update this file in the same commit. Files referenced: `src/app/(platform)/layout.tsx`, `src/app/(platform)/superadmin/page.tsx`, `src/app/(platform)/superadmin/companies/page.tsx`, `src/app/(platform)/superadmin/companies/new/page.tsx`, `src/app/(platform)/superadmin/companies/[id]/page.tsx`, `src/lib/platform/guard.ts`, `src/app/api/superadmin/companies/route.ts`, `src/lib/platform/schemas.ts`, `src/lib/document-numbering.ts`, `src/app/api/superadmin/companies/[id]/route.ts`, `src/app/api/superadmin/companies/[id]/plan/route.ts`, `src/lib/platform/modules.ts`, `src/app/api/superadmin/companies/[id]/access/route.ts`, `src/lib/platform/login-link.ts`, `src/app/api/superadmin/overview/route.ts`, `src/lib/platform/stats.ts`, `src/app/api/company/switch/route.ts`, `src/lib/rbac.ts`.
- `design.test.ts` checks the grid, the edges and every commit prefix (it must exist and be tagged with this module).

## Related
`content/design/index.ts`, `content/types.ts`, `content/modules/super-admin.ts`, `app/document/modules/[slug]/page.tsx`.
