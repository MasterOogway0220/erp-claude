# src/app/api/superadmin/companies/route.ts

> GET to list and search customers; POST to onboard one with its first admin.

## What it does
- **GET** `?q=`: companies not soft-deleted, filtered by `q` against name,
  GST, city and email (`contains`; MariaDB's default collation makes it
  case-insensitive), each with `stats`.
- **POST** `{ company, admin }`: validated by `createCompanySchema`. Creates the
  `CompanyMaster` row and an `ADMIN` user for it in one `$transaction`, then
  writes a `CREATE` audit row in the new company. 201 with `{ company, admin }`.
  409 if the admin email is taken; 400 with the first validation message.

## How it works
Emails are globally unique on `User`, so the email check runs before the
transaction for a friendly message. The unique index still decides a race
(P2002 maps to 409). Passwords use bcrypt cost 10, like the other user routes.

## Gotchas and constraints
The new company starts empty: no document number sequences, terms templates or
masters. Sequences are created lazily by `document-numbering.ts` on first use.

## Plan
GET rows include `status`, `trialEndsAt`, `maxUsers` and `modules`. POST
requires `plan` and creates the company as TRIAL ending one month from now
with the chosen user limit and modules.

## Related
`src/lib/platform/schemas.ts`, `src/lib/platform/stats.ts`, `src/lib/audit.ts`.

## Login link
POST gives every new company a login link (`uniqueSlug` from the company name, stored in `loginSlug`). A race on the same link hits the unique index and answers 409.

## Document counters
POST also creates the company's own document counters (`onboardingSequences`) in the same transaction, so its first quotation, order and invoice are number 1 of its own series.

## Own catalog
POST creates the company with `ownCatalog: true`: it starts with an empty catalog of its own and fills it by hand or Excel upload.
