# src/lib/document/content/modules/masters.ts

> The /document site's page content for the Masters (reference data) module: plain-language explanation plus technical detail, as typed data.

## Why this exists

The password-protected documentation site at `/document/modules/masters` explains each ERP module to readers with no technical background, with technical detail on demand. This file is that page's content. Without it the module has no page in the documentation site.

## What it does

Exports `doc: ModuleDoc` (shape in `src/lib/document/content/types.ts`). Prose strings may carry `{{id}}` or `{{id|text}}` glossary markers and backtick code, rendered by the documentation site's rich-text component.

## How it works

Plain data, no logic. Derived from: docs/code/src/app/api/masters/README.md, docs/code/src/app/(dashboard)/masters/README.md, docs/code/prisma/schema.prisma.md, the sidebar `navSections`, `prisma/schema.prisma` (CompanyMaster, EmployeeMaster) and `src/lib/masters/`. Claims that could not be confirmed in code were left out or stated as gaps.

## Gotchas and constraints

- This is documentation, so it goes stale silently. Update it in the same commit whenever a master's scoping (company versus global catalogue), the soft-delete rule, the catalogue import, or a Masters screen in the sidebar changes.
- Glossary ids used in markers must exist in the glossary content file, or they render as plain text.
- No em dashes or emoji in strings: the project's UI copy rules apply to the documentation site.

## Related

- `src/lib/document/content/types.ts`
- The module's own explainers under `docs/code/src/app/` and `docs/code/src/lib/`
