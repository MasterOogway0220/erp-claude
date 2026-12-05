# src/components/document/architecture-diagram.tsx

> Clickable architecture map: boxes on a 4 by 3 grid with SVG connection lines and an explanation panel.

## Why this exists
See [the docs site README](../../lib/document/README.md) for the design.

## What it does
Props `nodes` (`id, label, sub, col, row, body: ReactNode`) and `edges`.

## How it works
An SVG under the grid draws centre-to-centre lines (non-scaling stroke); the selected node's lines are solid accent. The panel lists connected nodes as buttons. Below 768 px it is a plain list without lines.

## Gotchas and constraints
Grid placement uses CSS variables `--c`/`--r` with `md:` arbitrary properties.

## Related
`src/lib/document/content/system.ts`, `src/app/document/system/page.tsx`.
