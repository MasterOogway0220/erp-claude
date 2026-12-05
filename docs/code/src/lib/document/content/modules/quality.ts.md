# src/lib/document/content/modules/quality.ts

> Plain-language and technical documentation content for the Quality: inspections, QC release, inspection prep, inspection offers, quality requirements module, rendered at `/document/modules/quality`.

## Why this exists
The password-protected `/document` site explains each ERP module to readers with no technical background, with technical detail on demand. This file is that module's content, kept as typed data (`ModuleDoc` from `../types.ts`) so the page renderer stays generic and the text can be reviewed like code.

## What it does
Exports `doc: ModuleDoc`: summary, business purpose, who uses it, screens (sidebar names and ERP paths), the step-by-step flow with optional technical notes, the main database models, rules, links to other modules (by slug), honest known gaps, and technical sections with repository file paths.

Prose strings may contain `{{id}}` or `{{id|text}}` glossary markers (ids must exist in the glossary) and backtick inline code. No em dashes, no emoji.

## How it works
Pure data, no logic. It was written by reading the code, not only the explainers, because some explainers lag the code. Sources:

- docs/code/src/app/api/quality/README.md, src/lib/quality/qap.ts.md, witness-percent.ts.md
- src/app/api/quality/inspections/route.ts (FAIL creates an NCR and rejects stock)
- src/app/api/quality/qc-release/route.ts
- src/app/api/quality/inspection-offers/[id]/route.ts (action-based status machine)
- src/lib/rbac.ts `MANAGER_ROLES`

## Domain notes
Domain terms are explained inside the content itself and through the glossary markers.

## Gotchas and constraints
Content claims are only as true as the code they describe. When this module's behaviour changes (statuses, rules, screens, routes), update this file in the same commit, as with any `docs/code/` explainer. Points where the content deliberately differs from older docs, or records something that needs an owner decision:

- `MANAGER_ROLES` currently lists every role, so the content says approval is open to all users. If that list is narrowed again, update the rule and the gap.

## Related
- `src/lib/document/content/types.ts` (the `ModuleDoc` shape)
- The module's API and page READMEs under `docs/code/src/app/`
