# src/lib/document/content/modules/dispatch-finance.ts

> Plain-language and technical documentation content for the Dispatch and Finance (packing lists, dispatch notes, dossier, invoices, credit and debit notes, payments, bank reconciliation) module, rendered at `/document/modules/dispatch-finance`.

## Why this exists
The password-protected `/document` site explains each ERP module to readers with no technical background, with technical detail on demand. This file is that module's content, kept as typed data (`ModuleDoc` from `../types.ts`) so the page renderer stays generic and the text can be reviewed like code.

## What it does
Exports `doc: ModuleDoc`: summary, business purpose, who uses it, screens (sidebar names and ERP paths), the step-by-step flow with optional technical notes, the main database models, rules, links to other modules (by slug), honest known gaps, and technical sections with repository file paths.

Prose strings may contain `{{id}}` or `{{id|text}}` glossary markers (ids must exist in the glossary) and backtick inline code. No em dashes, no emoji.

## How it works
Pure data, no logic. It was written by reading the code, not only the explainers, because some explainers lag the code. Sources:

- docs/code/src/app/api/dispatch/README.md and per-route docs
- src/app/api/dispatch/invoices/route.ts (GST split, numbering inside the transaction, credit/debit note checks)
- src/app/api/dispatch/payments/route.ts
- src/lib/pdf/dossier-data.ts.md
- src/lib/business-logic/e-invoice-generator.ts
- src/app/(dashboard)/dispatch/bank-reconciliation/page.tsx (localStorage)

## Domain notes
Domain terms are explained inside the content itself and through the glossary markers.

## Gotchas and constraints
Content claims are only as true as the code they describe. When this module's behaviour changes (statuses, rules, screens, routes), update this file in the same commit, as with any `docs/code/` explainer. Points where the content deliberately differs from older docs, or records something that needs an owner decision:

- The dispatch API README says place of supply follows the dispatch address. The invoice route actually compares `customer.state` with a hard-coded "Maharashtra" and uses the first line's tax rate. This content follows the code and lists it as a gap; the README is out of date on this point.

## Related
- `src/lib/document/content/types.ts` (the `ModuleDoc` shape)
- The module's API and page READMEs under `docs/code/src/app/`
