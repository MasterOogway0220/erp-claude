# src/components/document/chain-diagram.tsx

> The document chain from enquiry to payment as clickable steps with Previous/Next.

## Why this exists
See [the docs site README](../../lib/document/README.md) for the design.

## What it does
Prop `steps` (`id, label, side, module, moduleTitle, body`).

## How it works
Border style encodes who raises the document (dashed customer, solid us, dotted supplier) so meaning does not depend on colour.

## Gotchas and constraints
None.

## Related
`content/system.ts` `documentChain`, `src/app/document/page.tsx`.
