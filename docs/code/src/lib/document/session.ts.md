# src/lib/document/session.ts

> Pure functions for the /document password gate: key derivation, token sign/verify, password check, safe redirect.

## Why this exists
The docs site has its own shared password, separate from NextAuth. Keeping the crypto pure makes every rule testable without cookies or a server.

## What it does
`DOCS_COOKIE`, `DOCS_SESSION_MS` (7 days), `docsKey(password, extra)` (null when no password: fail closed), `signDocsToken(key, now)`, `verifyDocsToken(token, key, now)`, `checkDocsPassword(given, expected)`, `safeNext(next)`.

## How it works
Token is `v1.<expiresAtMs>.<base64url HMAC-SHA256>` over `v1.<expiresAtMs>`. Verify rejects bad shape, expiry in the past, expiry more than one session length (+1 min) ahead, and a MAC mismatch (constant-time via `secretEquals`). The key is SHA-256 of the password plus `NEXTAUTH_SECRET`, so a password change invalidates every cookie. The password compare hashes both sides first so length is not leaked; inputs over 512 chars are refused.

## Gotchas and constraints
`safeNext` only allows `/document` and `/document/<letters, digits, - and />`; anything else becomes `/document`, so the login form is not an open redirect.

## Related
Tested by `src/lib/document/session.test.ts`. Used by `gate.ts` and `src/app/api/document/login/route.ts`.
