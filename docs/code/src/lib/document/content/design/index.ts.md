# src/lib/document/content/design/index.ts

> Registry of the per-module diagrams and change themes.

## Why this exists
The module page looks designs up by slug; one registry keeps that in one place. See [the docs site README](../../README.md).

## What it does
`designs: ModuleDesign[]` and `designBySlug: Map<string, ModuleDesign>`.

## How it works
Imports each `<slug>.ts` in the folder. Order does not matter.

## Gotchas and constraints
`design.test.ts` fails if a file in the folder is missing from this list, so a new file cannot be silently ignored.

## Related
`design.test.ts`, `app/document/modules/[slug]/page.tsx`, `content/types.ts` (`ModuleDesign`).
