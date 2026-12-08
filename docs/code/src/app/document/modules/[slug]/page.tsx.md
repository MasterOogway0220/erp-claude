# src/app/document/modules/[slug]/page.tsx

> One module page: a summary box, three interactive views (high-level design, low-level design, development timeline) and the written documentation folded below.

## Why this exists
See [the docs site README](../../../../lib/document/README.md) for the design. The page used to be eight sections of prose; the owner asked for diagrams first and a dated history of what changed, so developers can answer a client's "when did this change, and why?"

## What it does
Route `/document/modules/[slug]`; 404 for an unknown slug (after the gate check). `#overview`, `#inside` and `#history` in the URL open that tab directly.

## How it works
- Summary box: first purpose paragraph plus four facts (who uses it, first built, last changed, number of named changes and commits) computed from the module's timeline.
- `ViewTabs` with three server-rendered panels: `DesignDiagram` for `design.hld` and `design.lld` (from `content/design/<slug>.ts`), and `ModuleTimeline` fed by `moduleTimeline(slug, design.themes)`. A module with no design file shows a short note instead of the diagrams; its timeline still works, with every commit on "Other changes" branches.
- Below, the original `ModuleDoc` sections as `Fold` disclosures (purpose, screens, step by step, data, rules, known gaps, connections, developer notes), each keeping its anchor id, then Previous/Next by registry order. `params` is a Promise (Next 16).

## Gotchas and constraints
- Connection slugs `system` and `system-deep` link to the design pages; anything else must be a module slug (tested).
- The timeline data (commit subjects of this module) is sent to the browser as props; it stays behind the docs gate like the rest of the page.

## Related
`content/types.ts`, `content/index.ts`, `content/design/index.ts`, `history-data.ts`, `components/document/{blocks,design-diagram,module-timeline,view-tabs}.tsx`.
