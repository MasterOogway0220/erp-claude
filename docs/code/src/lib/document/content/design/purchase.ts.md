# src/lib/document/content/design/purchase.ts

> Diagrams and dated change history for the Purchase module page (`/document/modules/purchase`).

## Why this exists
The module page opens with a high-level diagram, a low-level diagram and a timeline of how the module was built, so a developer can explain the module and its history to a client without reading code. See [the docs site README](../../README.md). The written explanation of the module itself is in [`content/modules/purchase.ts`](../modules/purchase.ts.md).

## What it does
Exports `design: ModuleDesign`:
- `hld`: 9 boxes (Orders, Purchase team, Purchase screens, Purchase, Purchase records, Vendors, Purchase order PDF, Inventory, Masters).
- `lld`: 12 boxes naming real routes, code and tables.
- `themes`: 13 named changes, oldest first; the first is the module's first build: "Requisitions, purchase orders and follow-up", "Purchase order PDF, variance alerts and vendor approval", "Roles, company separation and form fixes", "RFQs, comparative statements and a purchase dashboard", "A register of supplier quotations", "Editing draft purchase orders", "PDF buttons download the file", "The new product catalogue reaches purchase", "Vendor milestones, RFQ reminders and stored documents", "The client's requirements reach purchase", "Faster purchase screens", "Security review and company scoping", "Company letterhead on documents, tried and reverted".

## How it works
Plain data. Each theme lists 10-character commit hash prefixes from `data/history.json`; `module-timeline.ts` turns them into dated branches. Commits made after this file was written appear on the page as "Other changes, <month>" until someone adds them to a theme here.

## Gotchas and constraints
- The low-level boxes name real files and functions; when one of these is renamed or removed, update this file in the same commit. Files referenced: `src/app/api/purchase/requisitions/route.ts`, `src/app/api/purchase/requisitions/[id]/route.ts`, `src/app/api/purchase/rfq/route.ts`, `src/app/api/purchase/rfq/[id]/route.ts`, `src/app/api/purchase/rfq/[id]/quotations/route.ts`, `src/app/api/purchase/supplier-quotations/route.ts`, `src/app/api/purchase/supplier-quotations/[id]/documents/route.ts`, `src/app/api/cron/rfq-reminders/route.ts`, `src/lib/purchase/rfq-reminders.ts`, `src/lib/mailer.ts`, `src/app/api/purchase/comparative-statement/route.ts`, `src/app/api/purchase/comparative-statement/[id]/route.ts`, `src/app/api/purchase/orders/route.ts`, `src/app/api/purchase/orders/[id]/route.ts`, `src/lib/purchase/po-milestones.ts`, `src/app/api/purchase/orders/[id]/amend/route.ts`, `src/app/api/purchase/orders/[id]/pdf/route.tsx`, `src/lib/pdf/purchase-order-pdf.tsx`, `src/lib/business-logic/po-variance-detection.ts`, `src/app/api/purchase/orders/[id]/variance/route.ts`.
- `design.test.ts` checks the grid, the edges and every commit prefix (it must exist and be tagged with this module).

## Related
`content/design/index.ts`, `content/types.ts`, `content/modules/purchase.ts`, `app/document/modules/[slug]/page.tsx`.
