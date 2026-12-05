# src/lib/document/content/modules/inventory.ts

> Plain-language and technical documentation content for the Inventory and Warehouse (stock, GRN, reservation, warehouse intimation, stock issue) module, rendered at `/document/modules/inventory`.

## Why this exists
The password-protected `/document` site explains each ERP module to readers with no technical background, with technical detail on demand. This file is that module's content, kept as typed data (`ModuleDoc` from `../types.ts`) so the page renderer stays generic and the text can be reviewed like code.

## What it does
Exports `doc: ModuleDoc`: summary, business purpose, who uses it, screens (sidebar names and ERP paths), the step-by-step flow with optional technical notes, the main database models, rules, links to other modules (by slug), honest known gaps, and technical sections with repository file paths.

Prose strings may contain `{{id}}` or `{{id|text}}` glossary markers (ids must exist in the glossary) and backtick inline code. No em dashes, no emoji.

## How it works
Pure data, no logic. It was written by reading the code, not only the explainers, because some explainers lag the code. Sources:

- docs/code/src/app/api/inventory/README.md, warehouse/README.md, (dashboard)/inventory/README.md
- src/app/api/inventory/grn/route.ts (PO row lock, 10 percent excess check that only logs)
- src/app/api/sales-orders/[id]/reserve/route.ts and `validateFIFOReservation`
- src/app/api/inventory/stock-issue/[id]/route.ts (authorise transition and row lock)

## Domain notes
Domain terms are explained inside the content itself and through the glossary markers.

## Gotchas and constraints
Content claims are only as true as the code they describe. When this module's behaviour changes (statuses, rules, screens, routes), update this file in the same commit, as with any `docs/code/` explainer. Points where the content deliberately differs from older docs, or records something that needs an owner decision:

- The inventory API README says an MTC is mandatory at GRN. The code has `validateMandatoryAttachments` but nothing calls it, so this content lists it as a gap instead. If that check is wired in, update both.
- The FIFO query in `validateFIFOReservation` has no company filter; listed as a gap.

## Related
- `src/lib/document/content/types.ts` (the `ModuleDoc` shape)
- The module's API and page READMEs under `docs/code/src/app/`
