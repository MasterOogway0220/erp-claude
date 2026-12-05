# src/lib/document/history.ts

> Types and pure functions for the development-history timeline: commit classification and grouping into milestones.

## Why this exists
Shared by the snapshot script (Node, run by hand) and the site (server components), and unit tested.

## What it does
Types `Commit`, `CommitFile`, `MilestoneDef`, `Milestone`; `parseConventional(subject)`, `classifyModules(subject, paths)`, `groupCommits(commits, defs, gap=7)`, `stripTrailers(body)`.

## How it works
`groupCommits` walks commits oldest first; each definition takes everything up to and including its `lastCommit` hash prefix. A definition whose hash is missing (rebased away) is skipped and its commits fall to the next one. Commits after the last definition are split wherever two commits are more than `gap` days apart, and marked `auto`. `classifyModules` maps conventional-commit scopes and file path fragments (`MODULE_RULES`) to the module slugs of the docs site; docs/, graphify-out/ and package-lock churn are ignored.

## Gotchas and constraints
`MODULE_RULES` slugs must match the module pages in `content/modules/`. Path fragments are substring matches, so `/company` also catches `/api/company/switch`; that is intended (super admin).

## Related
Tested by `history.test.ts`. Used by `scripts/document/build-history.ts` and `history-data.ts`. Definitions in `data/milestones.ts`.
