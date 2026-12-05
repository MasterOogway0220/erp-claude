# src/components/document/history-explorer.tsx

> Interactive timeline: phase bars, filters, phases with summaries, commits, and per-commit detail.

## Why this exists
See [the docs site README](../../lib/document/README.md) for the design.

## What it does
Props `milestones` (headline commits only) and `moduleTitles`.

## How it works
Filters by module, kind (feature, fix, other) and text (title or hash prefix). Commit detail is fetched with TanStack Query from `/api/document/commits/[sha]` with a skeleton while loading and an error line on failure.

## Gotchas and constraints
Auto (unsummarised) phases render in grey with an explanation.

## Related
`src/app/document/history/page.tsx`, `src/app/api/document/commits/[sha]/route.ts`.
