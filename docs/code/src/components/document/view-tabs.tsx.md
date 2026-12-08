# src/components/document/view-tabs.tsx

> Accessible tabs for a module page's three views, with the active tab in the URL hash.

## Why this exists
Three large diagrams one under another made the page long; tabs let a reader pick the view. See [the docs site README](../../lib/document/README.md).

## What it does
`ViewTabs({ tabs: ViewTab[] })` where `ViewTab = { id, label, hint, content }`.

## How it works
WAI-ARIA tabs: `role=tablist/tab/tabpanel`, roving `tabIndex`, Left/Right arrows move. Choosing a tab calls `history.replaceState` with `#id`; on load and on `hashchange` a matching hash selects its tab. Panels are server-rendered and toggled with `hidden`.

## Gotchas and constraints
Tab ids must not collide with other anchor ids on the page (the folded sections use purpose, screens, flow, data, rules, gaps, connections, technical).

## Related
`app/document/modules/[slug]/page.tsx`.
