# src/lib/document/content/design/inventory.ts

> Diagrams and dated change history for the Inventory and Warehouse module page (`/document/modules/inventory`).

## Why this exists
The module page opens with a high-level diagram, a low-level diagram and a timeline of how the module was built, so a developer can explain the module and its history to a client without reading code. See [the docs site README](../../README.md). The written explanation of the module itself is in [`content/modules/inventory.ts`](../modules/inventory.ts.md).

## What it does
Exports `design: ModuleDesign`:
- `hld`: 10 boxes (Stores and warehouse staff, Sales and purchase staff, Inventory screen, Inventory and warehouse, Stock lines, Purchase, Quality, Orders, Dispatch, Issue slip and sheet).
- `lld`: 12 boxes naming real routes, code and tables.
- `themes`: 12 named changes, oldest first; the first is the module's first build: "Stock, receipts and issues", "Stores procedure gaps closed", "Warehouses as proper masters", "Several companies and dropdown fixes", "Preparing material for an order", "Soft delete tried and rolled back", "Wording and form fixes", "Inventory goes live", "Faster screens", "Adding stock without a GRN", "Security review fixes", "Documentation and letterhead".

## How it works
Plain data. Each theme lists 10-character commit hash prefixes from `data/history.json`; `module-timeline.ts` turns them into dated branches. Commits made after this file was written appear on the page as "Other changes, <month>" until someone adds them to a theme here.

## Gotchas and constraints
- The low-level boxes name real files and functions; when one of these is renamed or removed, update this file in the same commit. Files referenced: `src/app/(dashboard)/inventory/page.tsx`, `src/app/(dashboard)/inventory/grn/create/page.tsx`, `src/app/(dashboard)/inventory/stock/[id]/page.tsx`, `src/app/api/inventory/grn/route.ts`, `src/app/api/inventory/stock/route.ts`, `src/app/api/inventory/stock/import/route.ts`, `src/lib/inventory/stock-rows.ts`, `src/lib/inventory/stock-write.ts`, `src/app/api/sales-orders/[id]/reserve/route.ts`, `src/lib/validators/business-rules.ts`, `src/app/api/inventory/stock-issue/route.ts`, `src/app/api/inventory/stock-issue/[id]/route.ts`, `src/app/api/warehouse/intimation/route.ts`, `src/app/api/warehouse/intimation/[id]/details/route.ts`, `src/app/api/warehouse/intimation/[id]/generate-inspection-offer/route.ts`, `src/lib/quality/qap.ts`.
- `design.test.ts` checks the grid, the edges and every commit prefix (it must exist and be tagged with this module).

## Related
`content/design/index.ts`, `content/types.ts`, `content/modules/inventory.ts`, `app/document/modules/[slug]/page.tsx`.
