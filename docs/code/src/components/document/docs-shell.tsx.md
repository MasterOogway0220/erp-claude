# src/components/document/docs-shell.tsx

> Frame for every signed-in docs page: header, sidebar, main column, skip link, Sign out.

## Why this exists
See [the docs site README](../../lib/document/README.md) for the design.

## What it does
Prop `children`.

## How it works
Builds nav groups from the Start pages plus `modulesByGroup()`.

## Gotchas and constraints
Off-white background, brand blue `#4e6cad` as the single accent, borders rather than shadows, IBM Plex from the root layout. Title shortens to "documentation" under 640 px so the header fits at 375 px.

## Related
`nav-links.tsx`, `mobile-nav.tsx`, `src/app/document/layout.tsx`.
