# src/lib/document/content/design/admin-audit.ts

> Diagrams and dated change history for the Admin and Audit Log module page (`/document/modules/admin-audit`).

## Why this exists
The module page opens with a high-level diagram, a low-level diagram and a timeline of how the module was built, so a developer can explain the module and its history to a client without reading code. See [the docs site README](../../README.md). The written explanation of the module itself is in [`content/modules/admin-audit.ts`](../modules/admin-audit.ts.md).

## What it does
Exports `design: ModuleDesign`:
- `hld`: 10 boxes (Company administrator, Management and quality, Users tab, Audit tab, Traceability, Admin and audit, Logins, Audit log, Every other module, Company plan).
- `lld`: 12 boxes naming real routes, code and tables.
- `themes`: 11 named changes, oldest first; the first is the module's first build: "Audit log and traceability", "Role-based access", "Early unlabelled changes", "Quotation approval trail", "Super admin and company admin", "Fixes from reported bugs", "Audit log made reachable, sign-ins recorded", "Faster screens", "Frontend and accessibility follow-ups", "Closed an admin takeover hole", "User limits from company plans".

## How it works
Plain data. Each theme lists 10-character commit hash prefixes from `data/history.json`; `module-timeline.ts` turns them into dated branches. Commits made after this file was written appear on the page as "Other changes, <month>" until someone adds them to a theme here.

## Gotchas and constraints
- The low-level boxes name real files and functions; when one of these is renamed or removed, update this file in the same commit. Files referenced: `src/app/(dashboard)/admin/page.tsx`, `src/app/(dashboard)/admin/traceability/page.tsx`, `src/app/api/admin/users/route.ts`, `src/app/api/admin/users/[id]/route.ts`, `src/app/api/admin/audit-logs/route.ts`, `src/app/api/traceability/[heatNo]/route.ts`, `src/lib/rbac.ts`, `src/lib/rbac.user-write.test.ts`, `src/lib/platform/seats.ts`, `src/lib/audit.ts`, `src/lib/audit/audit-logger.ts`.
- `design.test.ts` checks the grid, the edges and every commit prefix (it must exist and be tagged with this module).

## Related
`content/design/index.ts`, `content/types.ts`, `content/modules/admin-audit.ts`, `app/document/modules/[slug]/page.tsx`.
