# src/app/document/system/deep/page.tsx

> Low-level design page: lifecycle table, deep topics and the data model explorer.

## Why this exists
See [the docs site README](../../../../lib/document/README.md) for the design.

## What it does
Route `/document/system/deep`, anchors `#lifecycle`, `#<topic id>`, `#data-model`.

## How it works
Groups `data/schema.json` models by `modelGroups`; anything unlisted goes to Other. Passes models and enums to the client explorer after the gate.

## Gotchas and constraints
`schema.json` is a snapshot; re-run `scripts/document/build-schema.ts` after schema changes.

## Related
`content/system.ts`, `schema-parse.ts`, `components/document/data-model-explorer.tsx`.
