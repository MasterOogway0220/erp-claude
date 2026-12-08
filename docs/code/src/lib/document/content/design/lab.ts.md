# src/lib/document/content/design/lab.ts

> Diagrams and dated change history for the Lab Letters and Lab Reports module page (`/document/modules/lab`).

## Why this exists
The module page opens with a high-level diagram, a low-level diagram and a timeline of how the module was built, so a developer can explain the module and its history to a client without reading code. See [the docs site README](../../README.md). The written explanation of the module itself is in [`content/modules/lab.ts`](../modules/lab.ts.md).

## What it does
Exports `design: ModuleDesign`:
- `hld`: 9 boxes (Quality team, Orders, Lab screens, Lab testing, Lab letters and reports, Lab letter PDF, Testing laboratory, Masters, Dispatch dossier).
- `lld`: 10 boxes naming real routes, code and tables.
- `themes`: 9 named changes, oldest first; the first is the module's first build: "Lab letters and reports", "Lab report pages and traceability", "Soft delete tried and rolled back", "Lab letters from the order", "PDF and form fixes", "Lab letters save again", "Faster screens", "Security and build fixes", "Letterhead change reverted".

## How it works
Plain data. Each theme lists 10-character commit hash prefixes from `data/history.json`; `module-timeline.ts` turns them into dated branches. Commits made after this file was written appear on the page as "Other changes, <month>" until someone adds them to a theme here.

## Gotchas and constraints
- The low-level boxes name real files and functions; when one of these is renamed or removed, update this file in the same commit. Files referenced: `src/app/(dashboard)/quality/lab-letters`, `src/app/(dashboard)/quality/lab-reports`, `src/app/api/quality/lab-letters/route.ts`, `src/app/api/quality/lab-letters/[id]/route.ts`, `src/app/api/sales-orders/[id]/processing/[itemId]/lab-letter/route.ts`, `src/app/api/quality/lab-letters/[id]/pdf/route.tsx`, `src/lib/pdf/lab-letter-pdf.tsx`, `src/app/api/quality/lab-reports/route.ts`, `src/app/api/quality/lab-reports/[id]/route.ts`, `src/lib/document-numbering.ts`, `src/lib/pdf/dossier-data.ts`, `src/app/api/dispatch/dispatch-notes/[id]/dossier/route.tsx`.
- `design.test.ts` checks the grid, the edges and every commit prefix (it must exist and be tagged with this module).

## Related
`content/design/index.ts`, `content/types.ts`, `content/modules/lab.ts`, `app/document/modules/[slug]/page.tsx`.
