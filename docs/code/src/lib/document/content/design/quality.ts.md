# src/lib/document/content/design/quality.ts

> Diagrams and dated change history for the Quality: Inspections and Release module page (`/document/modules/quality`).

## Why this exists
The module page opens with a high-level diagram, a low-level diagram and a timeline of how the module was built, so a developer can explain the module and its history to a client without reading code. See [the docs site README](../../README.md). The written explanation of the module itself is in [`content/modules/quality.ts`](../modules/quality.ts.md).

## What it does
Exports `design: ModuleDesign`:
- `hld`: 10 boxes (Quality team, Quality screens, Quality, Quality records, Inventory, NCR, Orders, TPI agency, Inspection offer PDF, Dispatch dossier).
- `lld`: 12 boxes naming real routes, code and tables.
- `themes`: 12 named changes, oldest first; the first is the module's first build: "Inspections and QC release", "Gaps found in user testing", "Admin roles and quality pages", "Mill test certificates inside quality", "Inspection prep and offers to the agency", "Soft delete tried and rolled back", "The order's quality plan", "Wording and form fixes", "Order processing gaps and meeting fixes", "Faster screens", "Security review fixes", "Documentation and letterhead".

## How it works
Plain data. Each theme lists 10-character commit hash prefixes from `data/history.json`; `module-timeline.ts` turns them into dated branches. Commits made after this file was written appear on the page as "Other changes, <month>" until someone adds them to a theme here.

## Gotchas and constraints
- The low-level boxes name real files and functions; when one of these is renamed or removed, update this file in the same commit. Files referenced: `src/app/(dashboard)/quality/page.tsx`, `src/app/(dashboard)/quality/inspection-prep/[id]`, `src/app/(dashboard)/quality/inspection-offers/[id]`, `src/app/api/quality/inspections/route.ts`, `src/lib/alerts.ts`, `src/app/api/quality/qc-release/route.ts`, `src/app/api/quality/inspection-prep/route.ts`, `src/app/api/quality/inspection-prep/[id]/items/[itemId]/heats/route.ts`, `src/app/api/quality/inspection-prep/[id]/items/[itemId]/heats/[heatId]/mtc/route.ts`, `src/app/api/quality/inspection-prep/[id]/generate-offer/route.ts`, `src/app/api/quality/inspection-offers/[id]/route.ts`, `src/app/api/quality/inspection-offers/[id]/pdf/route.tsx`, `src/lib/rbac.ts`, `src/lib/quality/qap.ts`, `src/lib/quality/witness-percent.ts`.
- `design.test.ts` checks the grid, the edges and every commit prefix (it must exist and be tagged with this module).

## Related
`content/design/index.ts`, `content/types.ts`, `content/modules/quality.ts`, `app/document/modules/[slug]/page.tsx`.
