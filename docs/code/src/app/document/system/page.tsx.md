# src/app/document/system/page.tsx

> High-level system design page.

## Why this exists
See [the docs site README](../../../lib/document/README.md) for the design.

## What it does
Route `/document/system`.

## How it works
Architecture diagram from `architectureNodes`/`Edges` with each node's plain text and technical detail pre-rendered; click-to-save steps; multi-company and hosting sections.

## Gotchas and constraints
Hosting facts (Vercel auto-deploy on master, MariaDB on Hostinger, migrate deploy only) come from project notes and the prisma docs; re-check when hosting changes.

## Related
`content/system.ts`, `components/document/architecture-diagram.tsx`.
