# src/lib/document/content/design/alerts.ts

> Diagrams and dated change history for the Alerts module page (`/document/modules/alerts`).

## Why this exists
The module page opens with a high-level diagram, a low-level diagram and a timeline of how the module was built, so a developer can explain the module and its history to a client without reading code. See [the docs site README](../../README.md). The written explanation of the module itself is in [`content/modules/alerts.ts`](../modules/alerts.ts.md).

## What it does
Exports `design: ModuleDesign`:
- `hld`: 7 boxes (Other modules, Live records, Alerts, Saved alerts, Top bar bell, Alerts page, Stores, quality, sales, purchase).
- `lld`: 10 boxes naming real routes, code and tables.
- `themes`: 7 named changes, oldest first; the first is the module's first build: "The alerts feed", "One shared way to raise an alert", "RFQ reminders", "Lighter on the database", "Alerts in the sandbox", "Security and polish review", "Changes from wider work".

## How it works
Plain data. Each theme lists 10-character commit hash prefixes from `data/history.json`; `module-timeline.ts` turns them into dated branches. Commits made after this file was written appear on the page as "Other changes, <month>" until someone adds them to a theme here.

## Gotchas and constraints
- The low-level boxes name real files and functions; when one of these is renamed or removed, update this file in the same commit. Files referenced: `src/app/api/po-acceptance/[id]/finalize/route.ts`, `src/app/api/quality/inspections/route.ts`, `src/app/api/sales-orders/[id]/allotment/route.ts`, `src/app/api/warehouse/intimation/[id]/generate-inspection-offer/route.ts`, `src/app/api/warehouse/intimation/[id]/details/[detailId]/route.ts`, `src/lib/alerts.ts`, `src/lib/alerts.test.ts`, `src/app/api/alerts/route.ts`, `src/app/api/alerts/[id]/route.ts`, `src/components/layout/topbar.tsx`, `src/app/(dashboard)/alerts/page.tsx`.
- `design.test.ts` checks the grid, the edges and every commit prefix (it must exist and be tagged with this module).

## Related
`content/design/index.ts`, `content/types.ts`, `content/modules/alerts.ts`, `app/document/modules/[slug]/page.tsx`.
