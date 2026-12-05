# src/components/document/data-model-explorer.tsx

> Browse database tables by business area and see each table's columns in plain words.

## Why this exists
See [the docs site README](../../lib/document/README.md) for the design.

## What it does
Props `groups` (title + parsed models) and `enums`.

## How it works
Search filters the table list; relation fields are buttons that jump to the linked table; enum fields list their values (first 8).

## Gotchas and constraints
Types are translated into words (`Decimal` = exact number) for non-technical readers.

## Related
`src/lib/document/schema-parse.ts`, `src/app/document/system/deep/page.tsx`.
