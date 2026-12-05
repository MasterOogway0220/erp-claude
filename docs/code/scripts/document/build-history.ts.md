# scripts/document/build-history.ts

> Writes the git history snapshot used by /document/history.

## Why this exists
See [the docs site README](../../src/lib/document/README.md) for the design.

## What it does
`npx tsx scripts/document/build-history.ts [ref]` (default HEAD) writes `src/lib/document/data/history.json` and prints any commits not yet covered by a written milestone.

## How it works
Runs `git log <ref> --reverse --no-merges --date-order --numstat` with control-character separators; renames resolve to the new path; graphify-out, package-lock and .next are excluded; files capped at the 40 largest per commit; author names only, emails never read; Co-Authored-By trailers stripped. Refuses to run in a shallow clone.

## Gotchas and constraints
Run from a full local clone, never on Vercel. Re-running keeps the summaries because they live in `milestones.ts`.

## Related
`src/lib/document/history.ts`, `src/lib/document/data/milestones.ts`.
