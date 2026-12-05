# src/app/(platform)/superadmin/page.tsx

> Console overview at `/superadmin`.

## What it does
Reads `/api/superadmin/overview`. Shows four tiles (companies, active users,
quotations this month, invoiced this month), then two lists: **Recently active**
(newest audit activity) and **Gone quiet** (no activity for 30 days). Each row
links to the company page and has Open dashboard.

## How it works
Client component, `useApiQuery` key `["superadmin","overview"]`. Skeletons while
loading, an inline error, and an empty message per list.

## Plans
The Companies tile shows trial and suspended counts. A "Trials ending" list
sits above the activity lists, and a red warning lists logins without a company.

## Related
`src/app/api/superadmin/overview/route.ts`.
