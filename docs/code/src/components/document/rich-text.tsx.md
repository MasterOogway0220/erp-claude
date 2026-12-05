# src/components/document/rich-text.tsx

> Renders documentation prose: text, code spans and glossary terms.

## Why this exists
See [the docs site README](../../lib/document/README.md) for the design.

## What it does
`Rich({ text })` (inline), `P({ text, className })` (paragraph).

## How it works
Server component: looks up each term in `glossaryById` and renders `<Term>` with the plain-text definition. Unknown ids render as their label.

## Gotchas and constraints
Must stay a server component; importing it in a client file would bundle the glossary.

## Related
`src/lib/document/rich.ts`, `term.tsx`.
