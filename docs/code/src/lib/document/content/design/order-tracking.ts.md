# src/lib/document/content/design/order-tracking.ts

> Diagrams and dated change history for the Order Tracking module page (`/document/modules/order-tracking`).

## Why this exists
The module page opens with a high-level diagram, a low-level diagram and a timeline of how the module was built, so a developer can explain the module and its history to a client without reading code. See [the docs site README](../../README.md). The written explanation of the module itself is in [`content/modules/order-tracking.ts`](../modules/order-tracking.ts.md).

## What it does
Exports `design: ModuleDesign`:
- `hld`: 8 boxes (Sales coordinators, managers, Order Tracking list, Order tracking detail, Order tracking, Orders, Purchase and goods receipt, Quality, lab, MTCs, Dispatch).
- `lld`: 10 boxes naming real routes, code and tables.
- `themes`: 5 named changes, oldest first; the first is the module's first build: "A seven-stage tracker for every order", "Each company tracks only its own orders", "Sales Order renamed Order", "Faster loading and safer dates", "Front-end follow-ups from the October review".

## How it works
Plain data. Each theme lists 10-character commit hash prefixes from `data/history.json`; `module-timeline.ts` turns them into dated branches. Commits made after this file was written appear on the page as "Other changes, <month>" until someone adds them to a theme here.

## Gotchas and constraints
- The low-level boxes name real files and functions; when one of these is renamed or removed, update this file in the same commit. Files referenced: `src/app/(dashboard)/po-tracking/page.tsx`, `src/app/(dashboard)/po-tracking/[id]/page.tsx`, `src/app/api/po-tracking/route.ts`, `src/app/api/po-tracking/[id]/route.ts`.
- `design.test.ts` checks the grid, the edges and every commit prefix (it must exist and be tagged with this module).

## Related
`content/design/index.ts`, `content/types.ts`, `content/modules/order-tracking.ts`, `app/document/modules/[slug]/page.tsx`.
