# src/lib/document/content/design/pdfs.ts

> Diagrams and dated change history for the Printed Documents, PDFs and Email module page (`/document/modules/pdfs`).

## Why this exists
The module page opens with a high-level diagram, a low-level diagram and a timeline of how the module was built, so a developer can explain the module and its history to a client without reading code. See [the docs site README](../../README.md). The written explanation of the module itself is in [`content/modules/pdfs.ts`](../modules/pdfs.ts.md).

## What it does
Exports `design: ModuleDesign`:
- `hld`: 8 boxes (Sales, purchase, stores, quality, accounts, Document modules, Download and Email buttons, Printed documents, Company details, PDF file, Email to customer or vendor, Mail server).
- `lld`: 11 boxes naming real routes, code and tables.
- `themes`: 16 named changes, oldest first; the first is the module's first build: "First PDFs through a hidden browser", "Making PDFs work in production", "Inquiry details and terms on quotations", "PDFs for orders, invoices and stores", "Chasing a host that could run a browser", "Quotation layout reworked", "Quotations drawn without a browser", "True A4 pages and a draft watermark", "The client's own quotation format", "Quotation header details", "Zero rates and Regret", "All PDFs drawn by the server", "Remarks, customer item IDs and the right contact", "Fixes from the 3 October meeting", "Changes from wider work", "Company letterhead on every document (reverted)".

## How it works
Plain data. Each theme lists 10-character commit hash prefixes from `data/history.json`; `module-timeline.ts` turns them into dated branches. Commits made after this file was written appear on the page as "Other changes, <month>" until someone adds them to a theme here.

## Gotchas and constraints
- The low-level boxes name real files and functions; when one of these is renamed or removed, update this file in the same commit. Files referenced: `src/app/api/quotations/[id]/pdf/route.tsx`, `src/app/api/dispatch/invoices/[id]/pdf/route.tsx`, `src/app/api/mtc/certificates/[id]/pdf/route.tsx`, `src/app/api/purchase/orders/[id]/pdf/route.tsx`, `vercel.json`, `src/app/api/quotations/[id]/email/route.tsx`, `src/app/api/po-acceptance/[id]/email/route.tsx`, `src/app/api/dispatch/invoices/[id]/email/route.tsx`, `src/app/api/dispatch/dispatch-notes/[id]/dossier/email/route.tsx`, `src/app/api/quotations/[id]/emails/route.ts`, `src/lib/pdf/quotation-pdf.tsx`, `src/lib/pdf/invoice-pdf.tsx`, `src/lib/pdf/mtc-certificate-pdf.tsx`, `src/lib/pdf/po-acceptance-pdf.tsx`, `src/lib/pdf/dossier-pdf.tsx`, `src/lib/pdf/primitives.tsx`, `src/lib/pdf/bordered-doc.tsx`, `src/lib/pdf/quotation-standard-template.ts`, `src/lib/pdf/quotation-nonstandard-template.ts`, `src/lib/pdf/po-acceptance-template.ts`, `src/lib/pdf/print-wrapper.ts`, `src/lib/pdf/dossier-data.ts`, `src/app/api/dispatch/dispatch-notes/[id]/bundle-pdf/route.tsx`, `src/app/api/dispatch/dispatch-notes/[id]/dossier/route.tsx`, `src/lib/mailer.ts`.
- `design.test.ts` checks the grid, the edges and every commit prefix (it must exist and be tagged with this module).

## Related
`content/design/index.ts`, `content/types.ts`, `content/modules/pdfs.ts`, `app/document/modules/[slug]/page.tsx`.
