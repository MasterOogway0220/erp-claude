# src/components/document/nav-links.tsx

> Sidebar link list with the current page marked.

## Why this exists
See [the docs site README](../../lib/document/README.md) for the design.

## What it does
Props `groups`, optional `onNavigate`.

## How it works
Client component (needs `usePathname`); receives only titles and hrefs.

## Gotchas and constraints
None.

## Related
`docs-shell.tsx`, `mobile-nav.tsx`.
