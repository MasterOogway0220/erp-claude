# src/lib/document/schema-parse.ts

> Minimal parser of `prisma/schema.prisma` for the data model explorer.

## Why this exists
The site must not read the schema file at runtime (Vercel file tracing would not include it), so a script snapshots it to JSON using this parser.

## What it does
`parseSchema(src)` returns `{ models: { name, fields, companyOwned }[], enums: { name, values }[] }`. Field flags: `list`, `optional`, `relation`, `enumType`, `id`.

## How it works
Regex over `model`/`enum` blocks; comments and `@@` lines dropped; a field is the first two words of a line. `companyOwned` = has a `companyId` field (58 models as of Dec 2026).

## Gotchas and constraints
Not a general Prisma parser: no views, composite types or attribute details. Boolean flags are optional because the snapshot drops `false` values to stay small.

## Related
`scripts/document/build-schema.ts`, `src/components/document/data-model-explorer.tsx`, `src/app/document/system/deep/page.tsx`.
