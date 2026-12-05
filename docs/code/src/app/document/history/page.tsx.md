# src/app/document/history/page.tsx

> Development history page.

## Why this exists
See [the docs site README](../../../lib/document/README.md) for the design.

## What it does
Route `/document/history`.

## How it works
Maps grouped milestones to headline-only props (no bodies or file lists) for `HistoryExplorer`; those load per commit from `/api/document/commits/[sha]`. Keeps the page payload around 100 KB instead of 700 KB.

## Gotchas and constraints
Refresh: `npx tsx scripts/document/build-history.ts master` in a full clone, then commit `data/history.json`.

## Related
`history-data.ts`, `components/document/history-explorer.tsx`.
