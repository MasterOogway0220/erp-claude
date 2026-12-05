# src/components/document/gate-screen.tsx

> Full-page password prompt shown instead of any docs page.

## Why this exists
See [the docs site README](../../lib/document/README.md) for the design.

## What it does
Prop `disabled`.

## How it works
Centred panel with the form inside a Suspense boundary and a skeleton fallback.

## Gotchas and constraints
Contains no documentation content by design.

## Related
`gate-form.tsx`, `src/app/document/layout.tsx`.
