# src/lib/document/content/design/sandbox.ts

> Diagrams and dated change history for the Sandbox Login (demo and training) module page (`/document/modules/sandbox`).

## Why this exists
The module page opens with a high-level diagram, a low-level diagram and a timeline of how the module was built, so a developer can explain the module and its history to a client without reading code. See [the docs site README](../../README.md). The written explanation of the module itself is in [`content/modules/sandbox.ts`](../modules/sandbox.ts.md).

## What it does
Exports `design: ModuleDesign`:
- `hld`: 7 boxes (Demo or training user, Every ERP screen, Sandbox, Copy of the data, Real data, Nightly refresh, Emails).
- `lld`: 12 boxes naming real routes, code and tables.
- `themes`: 4 named changes, oldest first; the first is the module's first build: "A safe demo login", "Previewing changes on the sandbox first", "Security reviews", "Documentation".

## How it works
Plain data. Each theme lists 10-character commit hash prefixes from `data/history.json`; `module-timeline.ts` turns them into dated branches. Commits made after this file was written appear on the page as "Other changes, <month>" until someone adds them to a theme here.

## Gotchas and constraints
- The low-level boxes name real files and functions; when one of these is renamed or removed, update this file in the same commit. Files referenced: `src/lib/auth.ts`, `prisma/seed-sandbox-user.ts`, `src/middleware.ts`, `src/lib/sandbox/headers.ts`, `src/lib/sandbox/context.ts`, `src/lib/rbac.ts`, `src/lib/sandbox/router.ts`, `src/lib/prisma.ts`, `src/lib/sandbox/adapter.ts`, `src/lib/sandbox/rewrite.ts`, `src/lib/sandbox/tables.ts`, `src/lib/sandbox/refresh.ts`, `src/app/api/sandbox/route.ts`, `src/app/api/cron/sandbox-refresh/route.ts`, `src/components/layout/sandbox-banner.tsx`, `src/lib/mailer.ts`.
- `design.test.ts` checks the grid, the edges and every commit prefix (it must exist and be tagged with this module).

## Related
`content/design/index.ts`, `content/types.ts`, `content/modules/sandbox.ts`, `app/document/modules/[slug]/page.tsx`.
