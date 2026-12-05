# src/lib/document/history-data.ts

> Server-only access to the committed history snapshot: grouped milestones, headline stats, one commit by hash.

## Why this exists
Keeps the ~700 KB `data/history.json` behind one import that only server code uses, so it never ships to the browser.

## What it does
`historyMilestones()` (memoised), `historyMeta()` (total, first, last, authors, head, generatedAt), `findCommit(sha)`.

## How it works
Imports the JSON and `data/milestones.ts` and calls `groupCommits` once per server instance.

## Gotchas and constraints
Never import this from a `"use client"` file.

## Related
`src/app/document/history/page.tsx`, `src/app/document/page.tsx`, `src/app/api/document/commits/[sha]/route.ts`.
