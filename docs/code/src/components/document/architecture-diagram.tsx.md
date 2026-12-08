# src/components/document/architecture-diagram.tsx

> Clickable architecture map: boxes on a grid sized to the content with SVG connection lines and an explanation panel.

## Why this exists
See [the docs site README](../../lib/document/README.md) for the design.

## What it does
Props `nodes` (`id, label, sub, col, row, body: ReactNode, tag?`), `edges`, optional `initial` (selected id; default `app`, else the first node). Used by the system page and, through `design-diagram.tsx`, by every module's high- and low-level diagram.

## How it works
An SVG under the grid draws centre-to-centre lines (non-scaling stroke); the selected node's lines are solid accent. The panel lists connected nodes as buttons. Below 768 px it is a plain list without lines.

## Gotchas and constraints
Grid placement uses CSS variables `--c`/`--r`, and grid size `--cols`/`--rows` (furthest col/row used + 1), with `md:` arbitrary properties. SVG height is 150 per row, so the system page (3 rows) keeps its old 1000 x 450 frame.

## Related
`src/lib/document/content/system.ts`, `src/app/document/system/page.tsx`, `design-diagram.tsx`.
