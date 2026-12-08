# src/lib/document/history-data.ts

> Server-only access to the committed history snapshot: grouped milestones, headline stats, one commit by hash, one module's timeline.

## Why this exists
Keeps the ~700 KB `data/history.json` behind one import that only server code uses, so it never ships to the browser.

## What it does
`historyMilestones()` (memoised), `historyMeta()` (total, first, last, authors, head, generatedAt), `findCommit(sha)`, `moduleTimeline(slug, themes)` (calls `buildModuleTimeline`, converts summaries to plain text for the client graph).

## How it works
Imports the JSON and `data/milestones.ts` and calls `groupCommits` once per server instance.

## Gotchas and constraints
Never import this from a `"use client"` file.

## Related
`src/app/document/history/page.tsx`, `src/app/document/page.tsx`, `src/app/api/document/commits/[sha]/route.ts`, `src/app/document/modules/[slug]/page.tsx`, `module-timeline.ts`.
