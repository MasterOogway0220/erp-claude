# src/lib/document/content/design/quotations.ts

> Diagrams and dated change history for the Quotations module page (`/document/modules/quotations`).

## Why this exists
The module page opens with a high-level diagram, a low-level diagram and a timeline of how the module was built, so a developer can explain the module and its history to a client without reading code. See [the docs site README](../../README.md). The written explanation of the module itself is in [`content/modules/quotations.ts`](../modules/quotations.ts.md).

## What it does
Exports `design: ModuleDesign`:
- `hld`: 11 boxes (Sales staff, Manager, Masters, Quotation forms, Quotation detail, Tenders, Quotations, Quotation records, Client P.O., PDF and email, Client).
- `lld`: 12 boxes naming real routes, code and tables.
- `themes`: 18 named changes, oldest first; the first is the module's first build: "The first quotation system", "Revisions with comparison and history", "Enquiry details, offer terms and currency", "Tidier forms and list", "Printing and emailing, first versions", "Changes from wider spring work", "Past prices and material codes", "Tenders inside quotations", "Defaults from the customer and live exchange rates", "Deleting without erasing, tried and rolled back", "PDF rebuilt in the client's own format", "Quotation numbers in the company's format", "Unpriced drafts, zero rates and regret lines", "Edits that keep what was saved", "New product masters reach quotations", "Faster lists and screens", "October meeting fixes", "Security review and company separation".

## How it works
Plain data. Each theme lists 10-character commit hash prefixes from `data/history.json`; `module-timeline.ts` turns them into dated branches. Commits made after this file was written appear on the page as "Other changes, <month>" until someone adds them to a theme here.

## Gotchas and constraints
- The low-level boxes name real files and functions; when one of these is renamed or removed, update this file in the same commit. Files referenced: `src/app/(dashboard)/quotations/create/standard/page.tsx`, `src/app/(dashboard)/quotations/create/nonstandard/page.tsx`, `src/components/quotations/standard-items-editor.tsx`, `src/app/(dashboard)/quotations/[id]/page.tsx`, `src/app/(dashboard)/quotations/[id]/compare/page.tsx`, `src/app/api/quotations/route.ts`, `src/lib/quotations/item-rows.ts`, `src/lib/quotations/listing.ts`, `src/app/api/quotations/[id]/route.ts`, `src/app/api/quotations/[id]/revise/route.ts`, `src/app/api/quotations/[id]/pdf/route.tsx`, `src/app/api/quotations/[id]/email/route.tsx`, `src/lib/document-numbering.ts`, `src/app/api/quotations/preview-number/route.ts`, `src/lib/quotations/pricing.ts`, `src/lib/quotations/currency.ts`, `src/lib/quotations/deal-owner.ts`, `src/lib/quotations/client-items.ts`, `src/lib/quotations/past-quote-match.ts`, `src/app/api/quotations/material-history/route.ts`, `src/lib/pdf/quotation-pdf.tsx`, `src/lib/pdf/quotation-standard-template.ts`, `src/lib/pdf/quotation-nonstandard-template.ts`, `src/lib/mailer.ts`.
- `design.test.ts` checks the grid, the edges and every commit prefix (it must exist and be tagged with this module).

## Related
`content/design/index.ts`, `content/types.ts`, `content/modules/quotations.ts`, `app/document/modules/[slug]/page.tsx`.
