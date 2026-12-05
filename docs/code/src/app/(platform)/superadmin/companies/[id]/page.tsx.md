# src/app/(platform)/superadmin/companies/[id]/page.tsx

> One customer at `/superadmin/companies/:id`.

## What it does
Header with name, type, location, GSTIN and "customer since", plus **Edit
details** and **Open dashboard**. Four tiles (active users, quotations, orders,
invoiced this month), a last-6-months table, the latest 15 audit events, and
the user list with role, status and last login.

## How it works
`params` is a Promise (Next 16), unwrapped with `use()`. Edit opens a dialog
that PATCHes only the fields that changed, then invalidates every
`["superadmin", ...]` query. A 404 shows "does not exist" instead of a generic error.

## Gotchas and constraints
Users are read-only here. Customers manage their own staff from their `/admin`
panel, and the operator can do the same after Open dashboard.

## Plan section
Status badge with trial end, users active of the limit, modules. "Edit plan"
opens a dialog: status, trial end date (end of that day, local time), user
limit or no limit, modules or "all modules, including future ones". Saves via
`PATCH ./plan`.

## Related
`GET/PATCH /api/superadmin/companies/:id`.

## Login access
Renders `LoginAccessSection` (`src/components/platform/login-access.tsx`) under the Plan section.
