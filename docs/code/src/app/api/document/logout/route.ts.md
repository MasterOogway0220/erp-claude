# src/app/api/document/logout/route.ts

> POST: clears the docs cookie and returns to /document.

## Why this exists
See [the docs site README](../../../../lib/document/README.md) for the design.

## What it does
303 to `/document`.

## How it works
Sets the cookie to empty with maxAge 0, same attributes as login.

## Gotchas and constraints
None.

## Related
`components/document/docs-shell.tsx` (Sign out button).
