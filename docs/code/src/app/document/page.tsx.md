# src/app/document/page.tsx

> Start-here page: what the ERP is, reading path, stats, interactive document chain, module directory and honest status.

## Why this exists
See [the docs site README](../../lib/document/README.md) for the design.

## What it does
Route `/document`.

## How it works
Server component. Builds the chain steps with pre-rendered prose for `ChainDiagram`. Stats come from `historyMeta()`; table count 115 and "200+" routes are written in (216 route files at time of writing).

## Gotchas and constraints
The Honest status list must be kept true: it names role enforcement being off, company separation hardening in progress, the Maharashtra-only invoice tax split, the MTC random results button and the platform phase status.

## Related
`content/system.ts`, `content/index.ts`, `components/document/chain-diagram.tsx`.
