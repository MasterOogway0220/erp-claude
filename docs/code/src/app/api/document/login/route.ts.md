# src/app/api/document/login/route.ts

> POST: checks the docs password and sets the signed docs cookie.

## Why this exists
See [the docs site README](../../../../lib/document/README.md) for the design.

## What it does
Form fields `password`, `next`. Always answers 303: to `next` on success (cookie set), to `next?error=wrong` or `?error=disabled` on failure.

## How it works
Reads form data, `checkDocsPassword` against `DOCS_PASSWORD`, waits 1.2 s on any failure, signs a 7-day token. Cookie: httpOnly, secure in production, sameSite lax, path `/` (so `/api/document/*` receives it).

## Gotchas and constraints
No shared rate limit (serverless, no store): the fixed delay is the only brute-force friction. Use a long random password. No CSRF token: a forged login can only log the victim into the same docs site.

## Related
`session.ts`, `gate.ts`, `components/document/gate-form.tsx`.
