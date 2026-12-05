# src/lib/document/gate.ts

> Reads the docs cookie on the server and answers ok / locked / disabled.

## Why this exists
Every docs page and docs API route needs the same check; one helper keeps them identical.

## What it does
`currentDocsKey()`, `docsAccess(): Promise<"ok"|"locked"|"disabled">`, `docsAuthed(): Promise<boolean>`.

## How it works
Derives the key from `DOCS_PASSWORD` and `NEXTAUTH_SECRET`; `disabled` when the password is unset. Uses `cookies()` from `next/headers`, so callers are dynamic.

## Gotchas and constraints
Pages call `docsAuthed()` even though the layout already gates: layouts and pages render independently in the App Router, and the page check guarantees content never reaches a response without the cookie.

## Related
`session.ts`, `src/app/document/layout.tsx`, every page under `src/app/document`, `src/app/api/document/commits/[sha]/route.ts`.
