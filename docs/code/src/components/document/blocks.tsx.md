# src/components/document/blocks.tsx

> Shared building blocks for docs pages: page heading, section, technical-detail disclosure, file list.

## Why this exists
See [the docs site README](../../lib/document/README.md) for the design.

## What it does
`PageHead`, `Section`, `TechDetail` (native `<details>`, keyboard accessible without JS), `FileList`.

## How it works
Server components.

## Gotchas and constraints
`TechDetail` is the one place the "Show technical detail" pattern is styled.

## Related
All docs pages.
