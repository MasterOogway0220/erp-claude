# src/components/document/blocks.tsx

> Shared building blocks for docs pages: page heading, section, folded section, technical-detail disclosure, file list.

## Why this exists
See [the docs site README](../../lib/document/README.md) for the design.

## What it does
`PageHead`, `Section`, `Fold` (a section folded shut by default, native `<details>` with the anchor id on it; the module page uses it for its written sections), `TechDetail` (native `<details>`, keyboard accessible without JS), `FileList`.

## How it works
Server components.

## Gotchas and constraints
`TechDetail` is the one place the "Show technical detail" pattern is styled.

## Related
All docs pages.
