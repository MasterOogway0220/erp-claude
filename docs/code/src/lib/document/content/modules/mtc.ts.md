# src/lib/document/content/modules/mtc.ts

> Plain-language and technical documentation content for the Mill Test Certificates: the received-certificate repository and the company's own issued certificates module, rendered at `/document/modules/mtc`.

## Why this exists
The password-protected `/document` site explains each ERP module to readers with no technical background, with technical detail on demand. This file is that module's content, kept as typed data (`ModuleDoc` from `../types.ts`) so the page renderer stays generic and the text can be reviewed like code.

## What it does
Exports `doc: ModuleDoc`: summary, business purpose, who uses it, screens (sidebar names and ERP paths), the step-by-step flow with optional technical notes, the main database models, rules, links to other modules (by slug), honest known gaps, and technical sections with repository file paths.

Prose strings may contain `{{id}}` or `{{id|text}}` glossary markers (ids must exist in the glossary) and backtick inline code. No em dashes, no emoji.

## How it works
Pure data, no logic. It was written by reading the code, not only the explainers, because some explainers lag the code. Sources:

- docs/code/src/app/api/mtc/README.md and the quality README's MTC section
- prisma/schema.prisma models MTCDocument, MTCMaterialSpec, MTCCertificate, MTCCertificateItem
- src/app/api/quality/mtc/[id]/route.ts (verification statuses, file required for VERIFIED)
- src/app/api/mtc/certificates/[id]/generate-results/route.ts and the create page's `generateHeatNo`

## Domain notes
Domain terms are explained inside the content itself and through the glossary markers.

## Gotchas and constraints
Content claims are only as true as the code they describe. When this module's behaviour changes (statuses, rules, screens, routes), update this file in the same commit, as with any `docs/code/` explainer. Points where the content deliberately differs from older docs, or records something that needs an owner decision:

- The gaps section states plainly that "Auto Generate Results" fills results with random in-range values and that heat numbers can be generated. This was read from the code; whether it is acceptable is a business decision the owner has not recorded.

## Related
- `src/lib/document/content/types.ts` (the `ModuleDoc` shape)
- The module's API and page READMEs under `docs/code/src/app/`
