# src/lib/document/content/glossary.ts

> Plain-language definitions of the piping, trade, quality, tax and software
> terms used across the `/document` site.

## Why this exists
The docs site is written for readers who do not know the piping trade or
software. Rather than define NB, MTC or GRN in every paragraph, prose uses a
`{{id}}` marker and the renderer shows this file's definition inline. The
glossary page lists every entry.

## What it does
Exports `glossary: GlossaryEntry[]` (shape in [`types.ts`](./types.ts.md)):
`id` (the marker key, case-sensitive), `term`, `short` (one or two sentences),
optional `long`, and a `category` (Piping, Trade documents, Quality,
Accounting and tax, Software).

## How it works
Pure data. Module content refers to entries by `id`; an id used in prose but
missing here renders as plain text, so keep the two in step.

## Domain notes
Meanings follow how the code uses each term: L1/L2/L3 is the landed-cost
ranking on a comparative statement (`docs/code/prisma/schema.prisma.md`); PSL
is the API 5L product specification level (`src/lib/masters/spec-import.ts.md`);
MTC 3.1/3.2 match the `MTCType` enum (EN 10204 types); NCR dispositions match
the `NCRDisposition` enum; credit and debit notes are `InvoiceType` values
raised against the customer.

## Gotchas and constraints
- Ids are referenced from many content files. Renaming one means updating
  every `{{id}}` that uses it.
- No em dashes or emoji (frontend copy rules).

## Related
`src/lib/document/content/modules/*.ts`, `src/components/document/` (renderer).
