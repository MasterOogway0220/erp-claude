# src/components/document/gate-form.tsx

> The password form.

## Why this exists
See [the docs site README](../../lib/document/README.md) for the design.

## What it does
Prop `disabled` (no password configured).

## How it works
Plain `<form method=post>` to `/api/document/login` with a hidden `next` = current path; shows the error from `?error=`. Reads search params, so it is wrapped in Suspense by `gate-screen.tsx` (Next 16 rule).

## Gotchas and constraints
Works without JavaScript.

## Related
`gate-screen.tsx`, `src/app/api/document/login/route.ts`.
