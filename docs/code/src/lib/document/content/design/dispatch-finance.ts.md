# src/lib/document/content/design/dispatch-finance.ts

> Diagrams and dated change history for the Dispatch and Finance module page (`/document/modules/dispatch-finance`).

## Why this exists
The module page opens with a high-level diagram, a low-level diagram and a timeline of how the module was built, so a developer can explain the module and its history to a client without reading code. See [the docs site README](../../README.md). The written explanation of the module itself is in [`content/modules/dispatch-finance.ts`](../modules/dispatch-finance.ts.md).

## What it does
Exports `design: ModuleDesign`:
- `hld`: 11 boxes (Dispatch staff, Accounts team, Dispatch screens, Dispatch and finance, Dispatch and money records, Orders and PO acceptance, Inventory, Quality, MTC and lab, PDFs and emails, Client, Bank statement).
- `lld`: 13 boxes naming real routes, code and tables.
- `themes`: 12 named changes, oldest first; the first is the module's first build: "Packing, dispatch, invoices and payments", "Credit and debit notes", "Invoice PDF, email and e-invoice", "Transporters and audit fixes", "Several companies and form fixes", "Soft delete tried and rolled back", "Dispatch dossier", "Wording and form fixes", "Faster screens", "Meeting fixes through the sandbox", "Security and payment safeguards", "Documentation and letterhead".

## How it works
Plain data. Each theme lists 10-character commit hash prefixes from `data/history.json`; `module-timeline.ts` turns them into dated branches. Commits made after this file was written appear on the page as "Other changes, <month>" until someone adds them to a theme here.

## Gotchas and constraints
- The low-level boxes name real files and functions; when one of these is renamed or removed, update this file in the same commit. Files referenced: `src/app/(dashboard)/dispatch/page.tsx`, `src/app/(dashboard)/dispatch/bank-reconciliation/page.tsx`, `src/app/api/dispatch/packing-lists/route.ts`, `src/app/api/dispatch/dispatch-notes/route.ts`, `src/app/api/dispatch/invoices/route.ts`, `src/app/api/dispatch/invoices/[id]/route.ts`, `src/lib/amount-in-words.ts`, `src/lib/document-numbering.ts`, `src/app/api/dispatch/payments/route.ts`, `src/app/api/dispatch/dispatch-notes/[id]/dossier/route.tsx`, `src/app/api/dispatch/dispatch-notes/[id]/bundle-pdf/route.tsx`, `src/app/api/dispatch/dispatch-notes/[id]/dossier/email/route.tsx`, `src/lib/pdf/dossier-data.ts`, `src/lib/pdf/dossier-pdf.tsx`, `src/app/api/dispatch/invoices/[id]/pdf/route.tsx`, `src/app/api/dispatch/invoices/[id]/email/route.tsx`, `src/app/api/dispatch/invoices/[id]/e-invoice/route.ts`, `src/lib/business-logic/e-invoice-generator.ts`, `src/lib/mailer.ts`.
- `design.test.ts` checks the grid, the edges and every commit prefix (it must exist and be tagged with this module).

## Related
`content/design/index.ts`, `content/types.ts`, `content/modules/dispatch-finance.ts`, `app/document/modules/[slug]/page.tsx`.
