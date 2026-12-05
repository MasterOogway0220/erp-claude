# src/components/platform/platform-shell.tsx

> Chrome around every console page.

## Why this exists
The console used to render inside the tenant `(dashboard)` layout, with the
tenant sidebar and topbar around a company picker. The operator is not a
tenant user, so the console now has its own frame.

## What it does
`<PlatformShell>` wraps children in `SessionProvider` and `TooltipProvider`,
then a 240px left rail (Overview, Companies, user and sign out) on `md+`, or
a top bar with the same links below that.

## How it works
Active link: exact match for Overview, prefix match for Companies. Sign out
uses `useLogout()`, which clears the query cache first.

## Gotchas and constraints
Add new console sections to `NAV`. The role check is not here; it is in
`src/app/(platform)/layout.tsx`, on the server.

## Related
`src/app/(platform)/layout.tsx`, `src/hooks/use-logout.ts`.
