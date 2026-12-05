# src/lib/document/content/modules/order-tracking.ts

> The /document site's page content for the Order Tracking module: plain-language explanation plus technical detail, as typed data.

## Why this exists

The password-protected documentation site at `/document/modules/order-tracking` explains each ERP module to readers with no technical background, with technical detail on demand. This file is that page's content. Without it the module has no page in the documentation site.

## What it does

Exports `doc: ModuleDoc` (shape in `src/lib/document/content/types.ts`). Prose strings may carry `{{id}}` or `{{id|text}}` glossary markers and backtick code, rendered by the documentation site's rich-text component.

## How it works

Plain data, no logic. Derived from: the stage logic in `src/app/api/po-tracking/[id]/route.ts` and `route.ts` (read directly, since the module README is brief), and the client status report PDF explainer. Claims that could not be confirmed in code were left out or stated as gaps.

## Gotchas and constraints

- This is documentation, so it goes stale silently. Update it in the same commit whenever any stage's rule, the completion formula or the set of documents read changes.
- Glossary ids used in markers must exist in the glossary content file, or they render as plain text.
- No em dashes or emoji in strings: the project's UI copy rules apply to the documentation site.

## Related

- `src/lib/document/content/types.ts`
- The module's own explainers under `docs/code/src/app/` and `docs/code/src/lib/`
