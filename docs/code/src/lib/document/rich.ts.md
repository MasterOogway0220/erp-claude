# src/lib/document/rich.ts

> Tokeniser for documentation prose markers: `{{id}}`, `{{id|label}}` and backtick code.

## Why this exists
Content is plain TS strings; this is the tiny markup they need without adopting MDX or a markdown dependency.

## What it does
`tokenize(input)`, `termIds(input)`, `plainText(input)`.

## How it works
One regex, applied left to right. A term without a label displays its id, with hyphens turned into spaces (`audit-log` shows as `audit log`). Nothing else is interpreted: no HTML, so content cannot inject markup.

## Gotchas and constraints
None beyond the above.

## Related
`src/components/document/rich-text.tsx`, `content/content.test.ts`.
