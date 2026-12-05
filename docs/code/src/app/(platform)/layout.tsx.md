# src/app/(platform)/layout.tsx

> Server layout for `/superadmin/*`: role check, then the console shell.

## Why this exists
The middleware only confirms a session exists. Without this check a tenant
user could load the console pages (the APIs would still refuse them with 403).

## What it does
No session: redirect to `/superadmin/login`. Signed in but not
`SUPER_ADMIN`, or a sandbox session: redirect to `/`. Otherwise render
`<PlatformShell>`.

## Gotchas and constraints
`/superadmin/login` is in the `(auth)` group, so this layout never wraps it
and the redirect cannot loop.

## Related
`src/components/platform/platform-shell.tsx`, `src/lib/platform/guard.ts`.

## Non-operators
A signed-in user who is not SUPER_ADMIN (or is the sandbox login) gets a 404, not a redirect into their company's dashboard. Signed-out visitors are sent to `/superadmin/login` by the middleware.
