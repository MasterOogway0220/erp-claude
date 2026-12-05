# src/lib/platform/schemas.ts

> zod contracts for creating and editing a customer company from the console.

## Why this exists
The older `POST /api/masters/company` copies almost any body field straight
into the row. The console validates instead: only listed fields pass through,
blanks become `null`, and GST and emails are checked.

## What it does
- `companyDetailsSchema`: name (required), type, address, city, state,
  pincode, GSTIN, PAN, email, phone, website.
- `createCompanySchema`: `{ company, admin: { name, email, password } }`.
  The admin email is lower-cased; the password minimum is `MIN_PASSWORD_LENGTH`
  (12) from `rbac.ts`, the same as everywhere else.
- `updateCompanySchema`: every company field optional.
- `firstIssue(error)`: first message, for `{ error }` responses.

## Domain notes
**GSTIN** is India's 15-character GST registration: 2-digit state code,
10-character PAN, entity number, a literal `Z`, and a check character. The
regex checks the shape, not the checksum.

## Gotchas and constraints
`.partial()` still runs each field's transform, so absent fields come back as
`null`. The PATCH route keeps only the keys the caller actually sent; reuse it
that way or you will blank fields.

## Plan contracts
`createCompanySchema` now requires `plan: { maxUsers (1..10000), modules (at
least one known key) }`. `updatePlanSchema` edits status, trialEndsAt,
maxUsers and modules; null clears a limit; an empty body is rejected.

## Related
`platform.test.ts`, `src/app/api/superadmin/companies/*`.
