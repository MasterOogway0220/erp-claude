# src/lib/document/content/design/reports.ts

> Diagrams and dated change history for the Dashboard and Reports module page (`/document/modules/reports`).

## Why this exists
The module page opens with a high-level diagram, a low-level diagram and a timeline of how the module was built, so a developer can explain the module and its history to a client without reading code. See [the docs site README](../../README.md). The written explanation of the module itself is in [`content/modules/reports.ts`](../modules/reports.ts.md).

## What it does
Exports `design: ModuleDesign`:
- `hld`: 9 boxes (Management, Sales, purchase, stores, quality, Dashboard, Report screens, Client status report, Reports module, Every other module, PDF and spreadsheet, Customer).
- `lld`: 11 boxes naming real routes, code and tables.
- `themes`: 9 named changes, oldest first; the first is the module's first build: "Dashboard and the first reports", "Reports behind access checks", "Charts and management figures", "Figures per company and test fixes", "Follow-on changes from other modules", "Faster screens", "Fixes from the 3 October meeting", "Security and reliability review", "Stricter company isolation".

## How it works
Plain data. Each theme lists 10-character commit hash prefixes from `data/history.json`; `module-timeline.ts` turns them into dated branches. Commits made after this file was written appear on the page as "Other changes, <month>" until someone adds them to a theme here.

## Gotchas and constraints
- The low-level boxes name real files and functions; when one of these is renamed or removed, update this file in the same commit. Files referenced: `src/app/(dashboard)/page.tsx`, `src/app/(dashboard)/reports/page.tsx`, `src/app/(dashboard)/reports/sales/page.tsx`, `src/app/(dashboard)/reports/customer-ageing/page.tsx`, `src/app/(dashboard)/reports/vendor-performance/page.tsx`, `src/app/(dashboard)/reports/client-status/page.tsx`, `src/app/api/reports/management-review/route.ts`, `src/app/api/reports/sales-dashboard/route.ts`, `src/app/api/reports/customer-ageing/route.ts`, `src/app/api/reports/vendor-performance/route.ts`, `src/app/api/reports/ncr-analysis/route.ts`, `src/app/api/reports/export/route.ts`, `src/app/api/reports/client-status/[salesOrderId]/route.ts`, `src/lib/pdf/client-status-report-template.ts`, `src/app/api/reports/client-status/[salesOrderId]/pdf/route.tsx`, `src/app/api/reports/client-status/[salesOrderId]/excel/route.ts`, `src/app/api/reports/client-status/[salesOrderId]/email/route.tsx`, `src/lib/pdf/client-status-report-pdf.tsx`, `src/lib/rbac.ts`, `src/lib/mailer.ts`.
- `design.test.ts` checks the grid, the edges and every commit prefix (it must exist and be tagged with this module).

## Related
`content/design/index.ts`, `content/types.ts`, `content/modules/reports.ts`, `app/document/modules/[slug]/page.tsx`.
