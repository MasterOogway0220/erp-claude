# src/lib/document/content/modules/admin-audit.ts

> Content for the Admin and Audit Log module page on the password-protected `/document` site (`/document/modules/admin-audit`).

## Why this exists
The `/document` site explains the ERP to readers with no technical background,
with technical detail available on demand. This file is the hand-written,
plain-language account of one module. Without it the module page has nothing
to render.

## What it does
Exports `doc: ModuleDoc` (shape in [`../types.ts`](../types.ts.md)). It covers
user management, the still-enforced `userWriteError` super admin guard, the two audit writers, and heat-number traceability.

## How it works
Pure data, no logic. Prose strings use `{{id}}` glossary markers (ids from
[`../glossary.ts`](../glossary.ts.md)) and backticks for inline code; the
renderer in `src/components/document/` turns them into term popovers and code.
`gaps` holds known limitations, stated honestly.

## Gotchas and constraints
- This is documentation of behaviour, not behaviour. When the code it
  describes changes, update this file in the same commit, or the docs site
  will tell readers something untrue.
- Every claim was checked against the code and `docs/code/` explainers at the
  time of writing. Sources: `src/lib/audit.ts`, `src/lib/rbac.ts`, `src/app/(dashboard)/admin/`.
- No em dashes or emoji in strings (frontend copy rules).

## Related
`src/lib/document/content/types.ts`, `src/lib/document/content/glossary.ts`, `src/lib/audit.ts`, `src/lib/rbac.ts`, `src/app/(dashboard)/admin/`.
