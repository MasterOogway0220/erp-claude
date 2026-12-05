# scripts/document/build-schema.ts

> Writes the Prisma schema snapshot used by the data model explorer.

## Why this exists
See [the docs site README](../../src/lib/document/README.md) for the design.

## What it does
`npx tsx scripts/document/build-schema.ts [path]` (default `prisma/schema.prisma`) writes `src/lib/document/data/schema.json`.

## How it works
Parses with `schema-parse.ts`, drops `false` flags to halve the size (~125 KB).

## Gotchas and constraints
Re-run after every schema change.

## Related
`src/lib/document/schema-parse.ts`.
