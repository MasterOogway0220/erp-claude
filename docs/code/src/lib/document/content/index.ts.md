# src/lib/document/content/index.ts

> The registry of module pages (in reading order) and the glossary lookup.

## Why this exists
One place that decides which module pages exist and in what order the sidebar, index and Previous/Next links show them.

## What it does
`modules`, `moduleBySlug`, `GROUP_ORDER`, `modulesByGroup()`, `glossary`, `glossaryById`.

## How it works
Static imports of each `modules/<slug>.ts`. Order follows the business flow, then the platform pages.

## Gotchas and constraints
Adding a module: create `modules/<slug>.ts` and its docs/code explainer, add it here, and add a `MODULE_RULES` entry in `history.ts` if commits should be classified under it.

## Related
Tested by `content.test.ts` (unique slugs, connections resolve, glossary ids exist, no em dashes or emoji).
