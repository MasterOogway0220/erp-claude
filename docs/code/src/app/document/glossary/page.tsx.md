# src/app/document/glossary/page.tsx

> Glossary page, grouped by category.

## Why this exists
See [the docs site README](../../../lib/document/README.md) for the design.

## What it does
Route `/document/glossary`, anchors `#<category>` and `#term-<id>`.

## How it works
Sorted alphabetically within each category; long definitions shown under the short one.

## Gotchas and constraints
Categories are the fixed list in `GlossaryEntry`.

## Related
`content/glossary.ts`.
