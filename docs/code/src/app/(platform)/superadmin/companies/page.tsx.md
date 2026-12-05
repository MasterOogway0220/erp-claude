# src/app/(platform)/superadmin/companies/page.tsx

> Customer list at `/superadmin/companies`: search, usage, Open dashboard.

## What it does
A search box (name, GST, city, email; 300ms debounce) over a table: company,
users (active / total), quotations (this month / all time), invoiced this month,
last activity, and Details / Open dashboard actions.

## How it works
Query key `["superadmin","companies",q]`; the server filters. Skeleton rows,
an empty state that names the search, and an inline error.

## Gotchas and constraints
No pagination; fine for tens of companies. Add it to the API before hundreds.

## Plan column
A Plan badge per company, and Users shows active / plan limit.

## Related
`src/app/api/superadmin/companies/route.ts`.
