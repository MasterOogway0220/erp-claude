# src/app/(platform)/superadmin/companies/new/page.tsx

> Onboarding form at `/superadmin/companies/new`.

## Why this exists
The old picker created a company and its admin in two separate calls, and the
second one silently switched the operator's active company. One form and one
transactional API call replaces both.

## What it does
Two sections: company details and the first admin login (name, email,
password of at least 12 characters). On success it goes to the new
company's page. Server errors (bad GSTIN, email already taken) show inline.

## Plan section
User limit (default 5) and module checkboxes (default all). The company
starts as a one-month trial.

## Related
`POST /api/superadmin/companies`, `src/lib/platform/schemas.ts`.
