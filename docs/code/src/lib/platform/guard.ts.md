# src/lib/platform/guard.ts

> `requireSuperAdmin()`: allow the request only for the platform operator.

## Why this exists
Platform routes read every customer's data. `checkAccess()` in `rbac.ts` is
built for tenant routes: it resolves an active company from the session or the
super admin's `activeCompanyId` cookie, and role gating there is currently
switched off. Reusing it would tie platform routes to whichever company the
operator last opened. This guard checks only the role.

## What it does
Returns `{ ok: true, session }` for a signed-in `SUPER_ADMIN`, otherwise
`{ ok: false, response }` with 401 (no session) or 403 (any other role).

## How it works
`getServerSession(authOptions)` then two checks: role must be `SUPER_ADMIN`,
and `isSandbox` must be false.

## Gotchas and constraints
- A sandbox session is refused even with the super admin role. Sandbox
  queries are rerouted to `sbx_*` copies by request header (see
  `src/lib/sandbox/`), and platform routes are not designed for that.
- The session's role comes from the JWT, re-verified against the DB on the
  interval set in `src/lib/auth.ts`, so a demoted operator keeps access for
  at most that window.

## Related
`src/app/api/superadmin/*`, `src/app/(platform)/layout.tsx` (same check for pages), `platform.test.ts`.
