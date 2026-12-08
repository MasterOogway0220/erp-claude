# src/lib/document/content/design/tenders.ts

> Diagrams and dated change history for the Tenders module page (`/document/modules/tenders`).

## Why this exists
The module page opens with a high-level diagram, a low-level diagram and a timeline of how the module was built, so a developer can explain the module and its history to a client without reading code. See [the docs site README](../../README.md). The written explanation of the module itself is in [`content/modules/tenders.ts`](../modules/tenders.ts.md).

## What it does
Exports `design: ModuleDesign`:
- `hld`: 10 boxes (Tender portals, Tendering staff, Tender form, Tender detail, Document numbering, Tenders, Tender records, Quotations, Client P.O., Orders).
- `lld`: 12 boxes naming real routes, code and tables.
- `themes`: 9 named changes, oldest first; the first is the module's first build: "Tender register with deposits and papers", "Quotations and orders from a tender", "Deleting without erasing, tried and rolled back", "Changes from wider work", "Tender papers kept safely", "Tenders live in the quotation list", "Tender terms and October fixes", "Client POs against tenders", "Company checks on every lookup".

## How it works
Plain data. Each theme lists 10-character commit hash prefixes from `data/history.json`; `module-timeline.ts` turns them into dated branches. Commits made after this file was written appear on the page as "Other changes, <month>" until someone adds them to a theme here.

## Gotchas and constraints
- The low-level boxes name real files and functions; when one of these is renamed or removed, update this file in the same commit. Files referenced: `src/app/(dashboard)/tenders/create/page.tsx`, `src/app/(dashboard)/tenders/[id]/page.tsx`, `src/app/(dashboard)/client-purchase-orders/create/page.tsx`, `src/app/api/tenders/route.ts`, `src/lib/document-numbering.ts`, `src/app/api/tenders/[id]/route.ts`, `src/app/api/tenders/[id]/documents/route.ts`, `src/app/api/tenders/[id]/documents/[docId]/route.ts`, `src/lib/storage/files.ts`, `src/app/api/tenders/for-client/route.ts`, `src/app/api/tenders/[id]/order-quotation/route.ts`, `src/lib/tenders/items.ts`, `src/lib/quotations/terms.ts`, `src/lib/tenders/order-quotation.ts`.
- `design.test.ts` checks the grid, the edges and every commit prefix (it must exist and be tagged with this module).

## Related
`content/design/index.ts`, `content/types.ts`, `content/modules/tenders.ts`, `app/document/modules/[slug]/page.tsx`.
