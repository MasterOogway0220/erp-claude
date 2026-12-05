# src/app/document/layout.tsx

> Layout for every /document page: noindex metadata, then either the password screen or the docs shell.

## Why this exists
See [the docs site README](../../lib/document/README.md) for the design.

## What it does
Metadata title template `%s | ERP documentation`, `robots: noindex, nofollow, nocache`. `dynamic = "force-dynamic"`.

## How it works
Calls `docsAccess()`; `locked` and `disabled` render `GateScreen`, `ok` renders `DocsShell` around the page.

## Gotchas and constraints
Pages re-check on their own (see `gate.ts`).

## Related
`src/lib/document/gate.ts`, `src/components/document/gate-screen.tsx`, `docs-shell.tsx`.
