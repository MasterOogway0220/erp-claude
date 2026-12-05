# src/lib/platform/login-link.ts

## Why it exists
The ERP is sold to many companies. Each company the super admin onboards gets its own sign-in page, `/c/<slug>/login`, and optionally its own domain (`erp.acme.com/login`). Signing in there only works for that company's users. This file holds the pure rules behind that, shared by NextAuth, the OTP route, the middleware and the console.

## What it exports
- `slugify`, `isValidSlug`, `uniqueSlug(name, taken)`: the link name. 3 to 60 lower-case letters, digits and single hyphens; reserved words (`api`, `login`, `superadmin`, `document`, ...) are refused so a link can never shadow a real route. `uniqueSlug` tries `name`, `name-2`, `name-3`...
- `loginPathFor(slug)`: `/c/<slug>/login`.
- `normalizeDomain`, `isValidDomain`: what the operator pastes (`https://ERP.Acme.com/`) becomes `erp.acme.com`.
- `isPrimaryHost(host, primaryHosts)`, `primaryHostsFromEnv(env)`: whether a request reached the main app (localhost, `*.vercel.app`, the host of `NEXTAUTH_URL`, any host in the `PRIMARY_HOSTS` comma list) or a company's custom domain.
- `companyLinkAllows(user, linkCompanyId)`: the security rule. The super admin never signs in on a company page; everyone else only on their own company's.

## Decisions
- The shared `/login` stays open to everyone (user decision 2026-12-05, to be locked down once more clients are live). NPipe has no slug and keeps `/login` unchanged.
- The link is a second barrier. The first is that every record is scoped to the signed-in user's company.

## Tests
`src/lib/platform/login-link.test.ts`.
