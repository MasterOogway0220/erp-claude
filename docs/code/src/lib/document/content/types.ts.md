# src/lib/document/content/types.ts

> TypeScript shapes for all documentation content: ModuleDoc, ModuleDesign, GlossaryEntry and their parts.

## Why this exists
Typed content means a missing section or a misspelt field fails `tsc`, not a page at runtime.

## What it does
`ModuleDoc` (slug, title, group, summary, purpose, whoUsesIt, screens, flow, data, rules, connections, gaps, technical), `GlossaryEntry`, `ModuleGroup`, `Prose`. For the module diagrams and timeline: `ModuleDesign` (slug, `hld`, `lld`, `themes`), `DesignDiagram` (nodes, edges), `DesignNode` (id, label, sub, `kind`, col, row, plain, technical, files), `DesignKind` (person, screen, api, logic, data, module, output, external), `DesignEdge`, `ChangeTheme` (id, title, summary, commit hash prefixes).

## How it works
Plain interfaces. Prose fields accept the markers described in `rich.ts`.

## Gotchas and constraints
Adding a field to `ModuleDoc` means updating all 22 module files and the module page.

## Related
`content/modules/*.ts`, `content/design/*.ts`, `content/glossary.ts`, `src/app/document/modules/[slug]/page.tsx`.
