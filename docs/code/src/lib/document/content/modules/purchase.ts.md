# src/lib/document/content/modules/purchase.ts

> Plain-language and technical documentation content for the Purchase (requisition, RFQ, comparative statement, purchase order, vendor tracking) module, rendered at `/document/modules/purchase`.

## Why this exists
The password-protected `/document` site explains each ERP module to readers with no technical background, with technical detail on demand. This file is that module's content, kept as typed data (`ModuleDoc` from `../types.ts`) so the page renderer stays generic and the text can be reviewed like code.

## What it does
Exports `doc: ModuleDoc`: summary, business purpose, who uses it, screens (sidebar names and ERP paths), the step-by-step flow with optional technical notes, the main database models, rules, links to other modules (by slug), honest known gaps, and technical sections with repository file paths.

Prose strings may contain `{{id}}` or `{{id|text}}` glossary markers (ids must exist in the glossary) and backtick inline code. No em dashes, no emoji.

## How it works
Pure data, no logic. It was written by reading the code, not only the explainers, because some explainers lag the code. Sources:

- docs/code/src/app/api/purchase/README.md
- src/app/api/purchase/** routes (requisition and PO transition maps, comparative statement ranking and the non-L1 justification check, PO amendment)
- src/lib/purchase/po-milestones.ts, rfq-reminders.ts and their docs
- src/lib/business-logic/auto-pr-generation.ts, po-variance-detection.ts

## Domain notes
Domain terms are explained inside the content itself and through the glossary markers.

## Gotchas and constraints
Content claims are only as true as the code they describe. When this module's behaviour changes (statuses, rules, screens, routes), update this file in the same commit, as with any `docs/code/` explainer. Points where the content deliberately differs from older docs, or records something that needs an owner decision:

- Value-banded approval is listed as a gap because `requiresApproval` in `src/lib/validators/business-rules.ts` has no caller.
- The variance gap says the PO is compared with the sales quotation behind its sales order, which is what `src/app/api/purchase/orders/[id]/variance/route.ts` does.

## Related
- `src/lib/document/content/types.ts` (the `ModuleDoc` shape)
- The module's API and page READMEs under `docs/code/src/app/`
