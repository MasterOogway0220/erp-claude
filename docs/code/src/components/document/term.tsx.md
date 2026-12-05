# src/components/document/term.tsx

> Inline glossary term that opens a definition on click, tap or keyboard.

## Why this exists
See [the docs site README](../../lib/document/README.md) for the design.

## What it does
Props `label`, `term`, `definition` (plain text).

## How it works
A button with `aria-expanded`; the panel closes on Escape or an outside click.

## Gotchas and constraints
Definitions arrive as props from the server, so the glossary is not bundled.

## Related
`rich-text.tsx`.
