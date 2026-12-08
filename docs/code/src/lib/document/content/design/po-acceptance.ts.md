# src/lib/document/content/design/po-acceptance.ts

> Diagrams and dated change history for the P.O. Acceptance module page (`/document/modules/po-acceptance`).

## Why this exists
The module page opens with a high-level diagram, a low-level diagram and a timeline of how the module was built, so a developer can explain the module and its history to a client without reading code. See [the docs site README](../../README.md). The written explanation of the module itself is in [`content/modules/po-acceptance.ts`](../modules/po-acceptance.ts.md).

## What it does
Exports `design: ModuleDesign`:
- `hld`: 10 boxes (Order-processing staff, Acceptance wizard, Acceptance detail, Client P.O., P.O. Acceptance, Alerts, Acceptance records, Acceptance letter, Client, Orders).
- `lld`: 12 boxes naming real routes, code and tables.
- `themes`: 11 named changes, oldest first; the first is the module's first build: "Acceptance in the first PO workflow", "Acceptance letter by PDF and email", "Three-step wizard with automatic letter", "Client PO moves to Accepted on every path", "Quality and stores alerted on issue", "Countersigned copy and order contact", "Faster lists and screens", "Totals that match the client PO", "Security review and company separation", "Per-company letterhead, tried and reverted", "Changes from wider work".

## How it works
Plain data. Each theme lists 10-character commit hash prefixes from `data/history.json`; `module-timeline.ts` turns them into dated branches. Commits made after this file was written appear on the page as "Other changes, <month>" until someone adds them to a theme here.

## Gotchas and constraints
- The low-level boxes name real files and functions; when one of these is renamed or removed, update this file in the same commit. Files referenced: `src/app/(dashboard)/po-acceptance/create/page.tsx`, `src/app/(dashboard)/po-acceptance/[id]/page.tsx`, `src/app/api/po-acceptance/route.ts`, `src/lib/document-numbering.ts`, `src/app/api/po-acceptance/[id]/finalize/route.ts`, `src/app/api/po-acceptance/[id]/route.ts`, `src/app/api/po-acceptance/[id]/pdf/route.tsx`, `src/app/api/po-acceptance/[id]/email/route.tsx`, `src/app/api/po-acceptance/[id]/emails/route.ts`, `src/lib/calc/cpo-totals.ts`, `src/lib/po-acceptance/advance-cpo.ts`, `src/lib/alerts.ts`, `src/lib/po-acceptance/letter.ts`, `src/lib/pdf/po-acceptance-pdf.tsx`, `src/lib/pdf/po-acceptance-template.ts`.
- `design.test.ts` checks the grid, the edges and every commit prefix (it must exist and be tagged with this module).

## Related
`content/design/index.ts`, `content/types.ts`, `content/modules/po-acceptance.ts`, `app/document/modules/[slug]/page.tsx`.
