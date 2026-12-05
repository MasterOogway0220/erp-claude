# src/components/document/mobile-nav.tsx

> Contents menu for screens under 1024 px.

## Why this exists
See [the docs site README](../../lib/document/README.md) for the design.

## What it does
Prop `groups`.

## How it works
Toggle button with `aria-expanded`; the panel drops below the header and closes on navigation.

## Gotchas and constraints
Hidden at `lg` and up, where the sidebar shows.

## Related
`nav-links.tsx`, `docs-shell.tsx`.
