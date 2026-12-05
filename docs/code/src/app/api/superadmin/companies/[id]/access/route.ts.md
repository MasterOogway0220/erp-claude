# src/app/api/superadmin/companies/[id]/access/route.ts

## Why it exists
`PATCH` sets a company's login link and custom domain from the super admin console. Body: `{ loginSlug?: string | null | "generate", customDomain?: string | null }`.

## Rules
- Super admin only (`requireSuperAdmin`).
- `"generate"` makes a free link from the company name. A given link must pass `isValidSlug`; a domain must pass `isValidDomain` after `normalizeDomain`.
- A domain needs a link; removing the link removes the domain.
- Duplicate link or domain: 409 (unique indexes).
- Audited with old and new values. Users already signed in are unaffected; the link only governs new sign-ins made through it.

## Tests
`src/lib/platform/login-access-routes.test.ts`.
