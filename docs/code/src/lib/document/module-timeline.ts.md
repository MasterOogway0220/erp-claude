# src/lib/document/module-timeline.ts

> Turns the git snapshot and a module's change themes into the trunk-and-branches timeline shown on its page.

## Why this exists
Developers asked for a record of what was built when, per module, to answer clients. Git already has the dates; this groups them into readable, named changes. See [the docs site README](./README.md).

## What it does
`buildModuleTimeline(commits, slug, themes): TimelineBranch[]`. Each branch has id, title, summary, `trunk`, `ungrouped`, `from`/`to` dates and its commits (sha, date, subject, kind, author).

## How it works
1. Keep commits whose `modules` include the slug (tagged by `classifyModules` in `history.ts`), oldest first.
2. Each theme claims the commits whose hash starts with one of its prefixes (7+ characters); a commit claimed twice goes to the first theme.
3. Unclaimed commits are grouped by calendar month into "Other changes, <month>" branches (`ungrouped: true`), so new work appears even before anyone names it.
4. Branches are sorted by first commit; the earliest is the trunk.

## Gotchas and constraints
Prefixes shorter than 7 characters are ignored so a stray short hash cannot claim many commits. Month grouping uses the commit's own date string (author's offset), labels use Asia/Kolkata.

## Related
Test: `module-timeline.test.ts`. Caller: `history-data.ts` (`moduleTimeline`). Data: `content/design/*.ts` themes, `data/history.json`.
