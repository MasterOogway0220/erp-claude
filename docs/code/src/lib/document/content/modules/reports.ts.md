# src/lib/document/content/modules/reports.ts

> Content for the Dashboard and Reports module page on the password-protected `/document` site (`/document/modules/reports`).

## Why this exists
The `/document` site explains the ERP to readers with no technical background,
with technical detail available on demand. This file is the hand-written,
plain-language account of one module. Without it the module page has nothing
to render.

## What it does
Exports `doc: ModuleDoc` (shape in [`../types.ts`](../types.ts.md)). It covers
the home dashboard at `/`, the reports index and each report, and the client status report in its three forms (PDF, Excel, email).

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
  time of writing. Sources: `src/app/(dashboard)/page.tsx`, `src/app/(dashboard)/reports/`, `src/app/api/reports/`.
- No em dashes or emoji in strings (frontend copy rules).

## Related
`src/lib/document/content/types.ts`, `src/lib/document/content/glossary.ts`, `src/app/(dashboard)/page.tsx`, `src/app/(dashboard)/reports/`, `src/app/api/reports/`.
