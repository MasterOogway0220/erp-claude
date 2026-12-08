# src/lib/document/module-timeline.test.ts

> Unit tests for buildModuleTimeline.

## Why this exists
The timeline is what developers will quote to clients; a dropped or double-counted commit would make it wrong without anyone noticing.

## What it does
Vitest. Covers: only the module's commits are used; themed commits land on named branches and the earliest is the only trunk; unthemed commits are never dropped (grouped by month); a commit claimed twice goes to the first theme; short prefixes are ignored.

## How it works
Builds six fake commits across three months and two modules.

## Gotchas and constraints
None.

## Related
`module-timeline.ts`.
