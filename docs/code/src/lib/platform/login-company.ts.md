# src/lib/platform/login-company.ts

## Why it exists
A company's login page is public, so it may show only the company's name, logo and brand colour. `loginCompanyBy({ loginSlug } | { customDomain })` loads exactly those fields with `realPrisma` (the page has no session, so no sandbox routing applies) and returns the props for `CompanyLoginForm`, or null for an unknown or soft-deleted company, or a company without a login link.

The logo is pointed at `/api/public/company-logo/<slug>`, because the stored file at `/api/files/<id>` needs a session the visitor does not have.
