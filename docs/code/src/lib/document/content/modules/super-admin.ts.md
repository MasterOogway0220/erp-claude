# src/lib/document/content/modules/super-admin.ts

> Content for the Super Admin Console (SaaS) module page on the password-protected `/document` site (`/document/modules/super-admin`).

## Why this exists
The `/document` site explains the ERP to readers with no technical background,
with technical detail available on demand. This file is the hand-written,
plain-language account of one module. Without it the module page has nothing
to render.

## What it does
Exports `doc: ModuleDoc` (shape in [`../types.ts`](../types.ts.md)). It covers
the platform console, plans, branding and the five-phase roadmap in `docs/specs/platform-admin.md`. It was written from master at commit 4a80a7a (5 December 2026), which is ahead of the branch this site was built on.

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
  time of writing. Sources: `docs/specs/platform-admin.md`, `src/lib/platform/`, `src/app/api/superadmin/`.
- No em dashes or emoji in strings (frontend copy rules).

## Related
`src/lib/document/content/types.ts`, `src/lib/document/content/glossary.ts`, `docs/specs/platform-admin.md`, `src/lib/platform/`, `src/app/api/superadmin/`.
