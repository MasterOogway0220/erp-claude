# src/lib/document/content/design/ncr.ts

> Diagrams and dated change history for the Non-Conformance Reports (NCR) module page (`/document/modules/ncr`).

## Why this exists
The module page opens with a high-level diagram, a low-level diagram and a timeline of how the module was built, so a developer can explain the module and its history to a client without reading code. See [the docs site README](../../README.md). The written explanation of the module itself is in [`content/modules/ncr.ts`](../modules/ncr.ts.md).

## What it does
Exports `design: ModuleDesign`:
- `hld`: 8 boxes (Quality team, Management, Quality inspection, NCR screens, Non-conformance, NCR records, Inventory, NCR analysis report).
- `lld`: 8 boxes naming real routes, code and tables.
- `themes`: 6 named changes, oldest first; the first is the module's first build: "Raising and closing NCRs", "Corrective action tracking and analysis", "Who may verify", "Form fixes", "Faster screens", "Changes from wider work".

## How it works
Plain data. Each theme lists 10-character commit hash prefixes from `data/history.json`; `module-timeline.ts` turns them into dated branches. Commits made after this file was written appear on the page as "Other changes, <month>" until someone adds them to a theme here.

## Gotchas and constraints
- The low-level boxes name real files and functions; when one of these is renamed or removed, update this file in the same commit. Files referenced: `src/app/(dashboard)/quality/ncr/page.tsx`, `src/app/(dashboard)/quality/ncr/create`, `src/app/(dashboard)/quality/ncr/[id]`, `src/app/api/quality/ncr/route.ts`, `src/app/api/quality/ncr/[id]/route.ts`, `src/app/api/quality/inspections/route.ts`, `src/lib/document-numbering.ts`, `src/lib/audit.ts`, `src/app/api/reports/ncr-analysis/route.ts`, `src/app/(dashboard)/reports/ncr-analysis/page.tsx`.
- `design.test.ts` checks the grid, the edges and every commit prefix (it must exist and be tagged with this module).

## Related
`content/design/index.ts`, `content/types.ts`, `content/modules/ncr.ts`, `app/document/modules/[slug]/page.tsx`.
