# src/app/api/superadmin/companies/[id]/route.ts

> GET one customer's full console view; PATCH its registration details.

## What it does
- **GET**: `company` (registration fields), `stats`, a 6-month `trend`, `users`
  (no password hashes), `recentActivity` (last 15 audit rows with user name).
  404 for unknown or soft-deleted ids.
- **PATCH**: any subset of `updateCompanySchema` fields. Only keys present in
  the body are written. Audited as `UPDATE` in the customer's company, listing
  the field names changed.

## Gotchas and constraints
PATCH cannot touch logo, financial year or warehouse address. Those stay with
the customer's own Company master screen.

## Plan and brand fields
GET and PATCH responses include `status`, `trialEndsAt`, `maxUsers`,
`modules` (parsed) and `brandColor`. Plan changes go through `./plan`.

## Related
`src/lib/platform/*`, `src/app/(platform)/superadmin/companies/[id]/page.tsx`.

## Login link
GET also returns `loginSlug` and `customDomain` for the console's Login access section.
