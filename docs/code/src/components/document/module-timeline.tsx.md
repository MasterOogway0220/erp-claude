# src/components/document/module-timeline.tsx

> A module's history drawn like a git graph: first build as the trunk, each later change as a dated branch.

## Why this exists
Developers need to answer "when was this built and what changed since?" for a client at a glance. See [the docs site README](../../lib/document/README.md).

## What it does
`ModuleTimeline({ branches })` (client). Left column: branch buttons, oldest first. Right: SVG graph with a month axis. Below: the selected branch's type, date range, commit count, summary and commit list.

## How it works
Width comes from a `ResizeObserver` so the SVG draws in real pixels (circles stay round). x is linear in time between the first and last commit; each branch curves off the trunk at its first commit and runs to its last (no merge-back curve: on busy modules it doubled the vertical lines); one dot per commit, blue for features, red for fixes, grey otherwise. Ungrouped branches are dashed. Clicking a lane or dot selects that branch.

## Gotchas and constraints
Below 640px the SVG is hidden; the button list and panel carry the same information. The graph is `role="img"`; the buttons are the accessible way in. Inside a hidden tab the width is 0 and the SVG is not drawn until the tab opens.

## Related
`lib/document/module-timeline.ts`, `view-tabs.tsx`, `app/document/modules/[slug]/page.tsx`.
