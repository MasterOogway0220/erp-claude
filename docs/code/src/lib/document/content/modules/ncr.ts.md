# src/lib/document/content/modules/ncr.ts

> Plain-language and technical documentation content for the Non-Conformance Reports module, rendered at `/document/modules/ncr`.

## Why this exists
The password-protected `/document` site explains each ERP module to readers with no technical background, with technical detail on demand. This file is that module's content, kept as typed data (`ModuleDoc` from `../types.ts`) so the page renderer stays generic and the text can be reviewed like code.

## What it does
Exports `doc: ModuleDoc`: summary, business purpose, who uses it, screens (sidebar names and ERP paths), the step-by-step flow with optional technical notes, the main database models, rules, links to other modules (by slug), honest known gaps, and technical sections with repository file paths.

Prose strings may contain `{{id}}` or `{{id|text}}` glossary markers (ids must exist in the glossary) and backtick inline code. No em dashes, no emoji.

## How it works
Pure data, no logic. It was written by reading the code, not only the explainers, because some explainers lag the code. Sources:

- src/app/api/quality/ncr/[id]/route.ts (transition map, closure field check, MANAGEMENT/SUPER_ADMIN verification)
- src/app/api/quality/inspections/route.ts (automatic NCR)
- src/app/(dashboard)/quality/ncr/create/page.tsx (the six NCR types)
- prisma/schema.prisma model NCR and enums NCRStatus, NCRDisposition

## Domain notes
Domain terms are explained inside the content itself and through the glossary markers.

## Gotchas and constraints
Content claims are only as true as the code they describe. When this module's behaviour changes (statuses, rules, screens, routes), update this file in the same commit, as with any `docs/code/` explainer. Points where the content deliberately differs from older docs, or records something that needs an owner decision:

- Evidence upload is listed as a gap: the PATCH route accepts `evidencePaths` but no screen sends it.

## Related
- `src/lib/document/content/types.ts` (the `ModuleDoc` shape)
- The module's API and page READMEs under `docs/code/src/app/`
