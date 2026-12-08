# src/lib/document/content/design/numbering.ts

> Diagrams and dated change history for the Document Numbering module page (`/document/modules/numbering`).

## Why this exists
The module page opens with a high-level diagram, a low-level diagram and a timeline of how the module was built, so a developer can explain the module and its history to a client without reading code. See [the docs site README](../../README.md). The written explanation of the module itself is in [`content/modules/numbering.ts`](../modules/numbering.ts.md).

## What it does
Exports `design: ModuleDesign`:
- `hld`: 7 boxes (Any user, Every document module, Document numbering, Counters, Company onboarding, Number preview, Printed documents).
- `lld`: 8 boxes naming real routes, code and tables.
- `themes`: 5 named changes, oldest first; the first is the module's first build: "Running numbers for every document", "Numbers for new modules", "Fixed the quotation save error", "Quotation numbers in the company's own format", "Each company gets its own numbers".

## How it works
Plain data. Each theme lists 10-character commit hash prefixes from `data/history.json`; `module-timeline.ts` turns them into dated branches. Commits made after this file was written appear on the page as "Other changes, <month>" until someone adds them to a theme here.

## Gotchas and constraints
- The low-level boxes name real files and functions; when one of these is renamed or removed, update this file in the same commit. Files referenced: `src/app/api/quotations/route.ts`, `src/app/api/dispatch/invoices/route.ts`, `src/lib/document-numbering.ts`, `src/app/api/dispatch/payments/route.ts`, `src/app/api/superadmin/companies/route.ts`, `src/app/api/quotations/preview-number/route.ts`.
- `design.test.ts` checks the grid, the edges and every commit prefix (it must exist and be tagged with this module).

## Related
`content/design/index.ts`, `content/types.ts`, `content/modules/numbering.ts`, `app/document/modules/[slug]/page.tsx`.
