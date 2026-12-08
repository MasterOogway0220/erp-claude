# src/components/document/design-diagram.tsx

> Renders a module's high- or low-level diagram content as the clickable architecture diagram, with a colour key.

## Why this exists
Both module diagrams use the same clickable component as the system page, so they behave the same. See [the docs site README](../../lib/document/README.md).

## What it does
`DesignDiagram({ diagram, initial? })`, `KindLegend({ kinds })`, `KIND_TAG` (label and colour per `DesignKind`).

## How it works
Server component. Maps each `DesignNode` to an `ArchNode`: the coloured kind tag, the plain explanation, and a "Show technical detail" disclosure with the technical note and file paths. The first node is selected initially.

## Gotchas and constraints
Kind colours are muted tones from the site palette so eight kinds stay distinguishable without a rainbow.

## Related
`architecture-diagram.tsx`, `blocks.tsx`, `rich-text.tsx`, `content/types.ts`.
