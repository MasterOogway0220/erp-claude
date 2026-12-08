# src/lib/document/content/design/masters.ts

> Diagrams and dated change history for the Masters (reference data) module page (`/document/modules/masters`).

## Why this exists
The module page opens with a high-level diagram, a low-level diagram and a timeline of how the module was built, so a developer can explain the module and its history to a client without reading code. See [the docs site README](../../README.md). The written explanation of the module itself is in [`content/modules/masters.ts`](../modules/masters.ts.md).

## What it does
Exports `design: ModuleDesign`:
- `hld`: 9 boxes (Admin and back office, Master screens, Postal code lookup, Masters, Company lists, Product catalogue, Client's Excel master files, Sales, purchase, stores staff, Every other module).
- `lld`: 12 boxes naming real routes, code and tables.
- `themes`: 14 named changes, oldest first; the first is the module's first build: "The first reference lists", "Masters overhaul: full-page forms and auto-fill", "Each company keeps its own lists", "Richer customer records and foreign addresses", "Buyer contacts and departments from the master", "Switching records off instead of deleting them", "Deleting masters: soft delete tried and rolled back", "Tidier list screens and a material code page", "Exchange rates and a customer's item history", "New product catalogue from the client's master files", "Faster dropdowns through caching", "Customer item IDs and meeting follow-ups", "Security review and stricter company separation", "New companies keep their own catalogue".

## How it works
Plain data. Each theme lists 10-character commit hash prefixes from `data/history.json`; `module-timeline.ts` turns them into dated branches. Commits made after this file was written appear on the page as "Other changes, <month>" until someone adds them to a theme here.

## Gotchas and constraints
- The low-level boxes name real files and functions; when one of these is renamed or removed, update this file in the same commit. Files referenced: `src/app/(dashboard)/masters/customers/page.tsx`, `src/app/(dashboard)/masters/customers/create/page.tsx`, `src/hooks/use-masters.ts`, `src/hooks/use-masters.test.ts`, `src/app/(dashboard)/masters/products/page.tsx`, `src/components/shared/product-material-select.tsx`, `src/components/masters/catalog-import.tsx`, `src/app/api/masters/customers/route.ts`, `src/app/api/masters/customers/[id]/route.ts`, `src/app/api/masters/products/route.ts`, `src/app/api/masters/products/[id]/route.ts`, `src/app/api/masters/sizes/route.ts`, `src/app/api/masters/catalog-import/[kind]/route.ts`, `src/lib/rbac.ts`, `src/lib/cache/master-cache.ts`, `src/lib/masters/catalog-scope.ts`, `src/lib/masters/catalog-import.ts`, `src/lib/masters/catalog-templates.ts`, `scripts/seed-new-masters.ts`, `src/lib/masters/spec-import.ts`.
- `design.test.ts` checks the grid, the edges and every commit prefix (it must exist and be tagged with this module).

## Related
`content/design/index.ts`, `content/types.ts`, `content/modules/masters.ts`, `app/document/modules/[slug]/page.tsx`.
