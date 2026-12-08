# scripts/document/build-history.ts

> Writes the git history snapshot used by /document/history and by every module page's timeline.

## Why this exists
See [the docs site README](../../src/lib/document/README.md) for the design. Module timelines must keep up with new work without anyone remembering to regenerate them, so `npm run build` runs this in `--merge` mode.

## What it does
- `npx tsx scripts/document/build-history.ts [ref]` (default HEAD): full rebuild of `src/lib/document/data/history.json`; prints commits not yet covered by a written milestone. Refuses a shallow clone.
- `--merge` (what the `build` script runs): keeps the committed snapshot and appends only commits it does not have. Never fails the build.

## How it works
Runs `git log <ref> --reverse --no-merges --date-order --numstat` with control-character separators; renames resolve to the new path; graphify-out, package-lock and .next are excluded; files capped at the 40 largest per commit; author names only, emails never read; Co-Authored-By trailers stripped.

In `--merge` mode: if the clone is shallow it first tries `git fetch --unshallow` (60 s timeout, failure ignored). Commits whose hash is already in the snapshot are skipped. If the oldest visible commit of a still-shallow clone is new to the snapshot, it is dropped with a warning: in a shallow clone that commit has no parent, so git reports every file in the repo as added. Any error (no git, no `.git` directory) is caught by an `uncaughtException` handler that logs and exits 0, leaving the committed snapshot in place.

## Gotchas and constraints
- Vercel clones shallow. If more commits were pushed since the last committed snapshot than the clone holds and the unshallow fetch fails, the middle ones are missing from that deploy (the warning says so in the build log). Running a full rebuild locally and committing the JSON closes the gap.
- The JSON written during a Vercel build is not committed back; each deploy recomputes it from the committed snapshot.
- Re-running keeps the milestone summaries (`milestones.ts`) and the module change themes (`content/design/*.ts`) because they reference commits by hash.

## Related
`src/lib/document/history.ts`, `src/lib/document/module-timeline.ts`, `src/lib/document/data/milestones.ts`, `package.json` (`build`).
