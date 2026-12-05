# src/app/document/modules/[slug]/page.tsx

> One module page, rendered from its `ModuleDoc`.

## Why this exists
See [the docs site README](../../../../lib/document/README.md) for the design.

## What it does
Route `/document/modules/[slug]`; 404 for an unknown slug (after the gate check).

## How it works
Sections: purpose, screens, step by step (each with optional technical detail), data, rules, known gaps, connections, developer notes, Previous/Next by registry order. `params` is a Promise (Next 16).

## Gotchas and constraints
Connection slugs `system` and `system-deep` link to the design pages; anything else must be a module slug (tested).

## Related
`content/types.ts`, `content/index.ts`, `components/document/blocks.tsx`.
