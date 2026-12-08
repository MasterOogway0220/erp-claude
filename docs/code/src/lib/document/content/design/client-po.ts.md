# src/lib/document/content/design/client-po.ts

> Diagrams and dated change history for the Client P.O. Register module page (`/document/modules/client-po`).

## Why this exists
The module page opens with a high-level diagram, a low-level diagram and a timeline of how the module was built, so a developer can explain the module and its history to a client without reading code. See [the docs site README](../../README.md). The written explanation of the module itself is in [`content/modules/client-po.ts`](../modules/client-po.ts.md).

## What it does
Exports `design: ModuleDesign`:
- `hld`: 10 boxes (Client, Order-processing staff, Quotations, Register client PO, Register and detail, Tenders, Client P.O., Client PO records, P.O. Acceptance, Orders).
- `lld`: 12 boxes naming real routes, code and tables.
- `themes`: 11 named changes, oldest first; the first is the module's first build: "Client PO register in the PO workflow", "Negotiated rates and delivery dates", "Export orders and the May redesign", "Accepted once the acceptance is issued", "Dispatch address chosen at registration", "Delivery period, part orders and the signed copy", "Faster lists and screens", "October meeting fixes", "Client POs against tenders", "Security review and company separation", "Changes from wider work".

## How it works
Plain data. Each theme lists 10-character commit hash prefixes from `data/history.json`; `module-timeline.ts` turns them into dated branches. Commits made after this file was written appear on the page as "Other changes, <month>" until someone adds them to a theme here.

## Gotchas and constraints
- The low-level boxes name real files and functions; when one of these is renamed or removed, update this file in the same commit. Files referenced: `src/app/(dashboard)/client-purchase-orders/create/page.tsx`, `src/lib/dates.ts`, `src/app/(dashboard)/client-purchase-orders/[id]/page.tsx`, `src/app/api/quotations/[id]/balance/route.ts`, `src/app/api/tenders/for-client/route.ts`, `src/app/api/tenders/[id]/order-quotation/route.ts`, `src/app/api/client-purchase-orders/route.ts`, `src/app/api/client-purchase-orders/[id]/route.ts`, `src/app/api/client-purchase-orders/[id]/rate-revisions/route.ts`, `src/lib/calc/cpo-balance.ts`, `src/lib/calc/cpo-charges.ts`, `src/lib/document-numbering.ts`, `src/lib/fx/get-rate.ts`, `src/lib/quotations/terms.ts`.
- `design.test.ts` checks the grid, the edges and every commit prefix (it must exist and be tagged with this module).

## Related
`content/design/index.ts`, `content/types.ts`, `content/modules/client-po.ts`, `app/document/modules/[slug]/page.tsx`.
