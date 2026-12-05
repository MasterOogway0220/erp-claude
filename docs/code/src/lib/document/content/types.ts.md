# src/lib/document/content/types.ts

> TypeScript shapes for all documentation content: ModuleDoc, GlossaryEntry and their parts.

## Why this exists
Typed content means a missing section or a misspelt field fails `tsc`, not a page at runtime.

## What it does
`ModuleDoc` (slug, title, group, summary, purpose, whoUsesIt, screens, flow, data, rules, connections, gaps, technical), `GlossaryEntry`, `ModuleGroup`, `Prose`.

## How it works
Plain interfaces. Prose fields accept the markers described in `rich.ts`.

## Gotchas and constraints
Adding a field to `ModuleDoc` means updating all 22 module files and the module page.

## Related
`content/modules/*.ts`, `content/glossary.ts`, `src/app/document/modules/[slug]/page.tsx`.
