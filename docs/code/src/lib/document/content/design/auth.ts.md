# src/lib/document/content/design/auth.ts

> Diagrams and dated change history for the Login, Security and Company Separation module page (`/document/modules/auth`).

## Why this exists
The module page opens with a high-level diagram, a low-level diagram and a timeline of how the module was built, so a developer can explain the module and its history to a client without reading code. See [the docs site README](../../README.md). The written explanation of the module itself is in [`content/modules/auth.ts`](../modules/auth.ts.md).

## What it does
Exports `design: ModuleDesign`:
- `hld`: 10 boxes (Company staff, Platform operator, Login pages, Console sign-in, Sign-in and session, Access gate, Email, Users and companies, The rest of the ERP, Audit log).
- `lld`: 12 boxes naming real routes, code and tables.
- `themes`: 15 named changes, oldest first; the first is the module's first build: "Email and password sign-in", "Roles and access checks", "Companies and the super admin", "Access for new modules", "Stable sign-in and a cleaner login page", "Deactivated employees cannot sign in", "Every module open to every user", "No more sign-outs mid-quotation", "Emailed login codes, kept dormant", "Outage is not a wrong password", "Stay signed in, every page protected", "Sandbox login", "Security reviews", "Company plans and stricter separation", "Per-company login links".

## How it works
Plain data. Each theme lists 10-character commit hash prefixes from `data/history.json`; `module-timeline.ts` turns them into dated branches. Commits made after this file was written appear on the page as "Other changes, <month>" until someone adds them to a theme here.

## Gotchas and constraints
- The low-level boxes name real files and functions; when one of these is renamed or removed, update this file in the same commit. Files referenced: `src/app/(auth)/login/page.tsx`, `src/app/(auth)/c/[slug]/login/page.tsx`, `src/app/(auth)/domain-login/page.tsx`, `src/app/(auth)/superadmin/login/page.tsx`, `src/lib/platform/login-company.ts`, `src/app/api/auth/otp/request/route.ts`, `src/lib/auth/otp-policy.ts`, `src/lib/auth/otp.ts`, `src/lib/auth.ts`, `src/app/api/auth/[...nextauth]/route.ts`, `src/lib/platform/modules.ts`, `src/lib/auth/db-down.ts`, `src/middleware.ts`, `src/lib/platform/login-link.ts`, `src/lib/rbac.ts`, `src/lib/access/module-access.ts`, `src/app/api/auth/change-password/route.ts`, `src/lib/audit.ts`.
- `design.test.ts` checks the grid, the edges and every commit prefix (it must exist and be tagged with this module).

## Related
`content/design/index.ts`, `content/types.ts`, `content/modules/auth.ts`, `app/document/modules/[slug]/page.tsx`.
