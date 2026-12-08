# src/lib/document/content/design/orders.ts

> Diagrams and dated change history for the Orders (sales orders) module page (`/document/modules/orders`).

## Why this exists
The module page opens with a high-level diagram, a low-level diagram and a timeline of how the module was built, so a developer can explain the module and its history to a client without reading code. See [the docs site README](../../README.md). The written explanation of the module itself is in [`content/modules/orders.ts`](../modules/orders.ts.md).

## What it does
Exports `design: ModuleDesign`:
- `hld`: 9 boxes (Order-processing staff, Accepted client PO, Order workspace, Orders, Orders and their lines, Warehouse, Purchase, Quality, lab, dispatch, Order tracking).
- `lld`: 12 boxes naming real routes, code and tables.
- `themes`: 11 named changes, oldest first; the first is the module's first build: "Sales orders in the first ERP", "Review page fixes and company separation", "Orders from client POs and tenders", "Order processing and stock allotment", "One order workspace, renamed Order Processing", "Order quality plan and lab letters from a line", "Quotation to order linking fixes", "The client's requirements reach purchase", "Faster order screens", "Changes from the October client meetings", "Security review and company scoping".

## How it works
Plain data. Each theme lists 10-character commit hash prefixes from `data/history.json`; `module-timeline.ts` turns them into dated branches. Commits made after this file was written appear on the page as "Other changes, <month>" until someone adds them to a theme here.

## Gotchas and constraints
- The low-level boxes name real files and functions; when one of these is renamed or removed, update this file in the same commit. Files referenced: `src/app/(dashboard)/sales/[id]/page.tsx`, `src/components/order-wizard/OrderWizard.tsx`, `src/components/order-wizard/ReviewStep.tsx`, `src/components/order-wizard/ProcessStep.tsx`, `src/components/order-wizard/AllotmentStep.tsx`, `src/app/api/sales-orders/from-cpo/route.ts`, `src/app/api/sales-orders/route.ts`, `src/app/(dashboard)/sales/create/page.tsx`, `src/lib/calc/po-vs-quotation.ts`, `src/app/api/sales-orders/[id]/processing/route.ts`, `src/app/api/sales-orders/[id]/processing/[itemId]/route.ts`, `src/app/api/sales-orders/[id]/processing/[itemId]/lab-letter/route.ts`, `src/app/api/sales-orders/[id]/qap/route.ts`, `src/lib/quality/qap.ts`, `src/app/api/sales-orders/[id]/allotment/route.ts`, `src/app/api/sales-orders/[id]/allotment/analyze/route.ts`, `src/lib/business-logic/technical-requirements.ts`, `src/app/api/sales-orders/[id]/reserve/route.ts`, `src/app/api/sales-orders/[id]/generate-pr/route.ts`, `src/lib/business-logic/auto-pr-generation.ts`.
- `design.test.ts` checks the grid, the edges and every commit prefix (it must exist and be tagged with this module).

## Related
`content/design/index.ts`, `content/types.ts`, `content/modules/orders.ts`, `app/document/modules/[slug]/page.tsx`.
