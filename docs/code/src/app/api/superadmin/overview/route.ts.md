# src/app/api/superadmin/overview/route.ts

> GET `/api/superadmin/overview`: platform totals and the activity lists.

## What it does
Returns `totals` (companies, active users, quotations and invoices this month,
invoice value this month), `mostActive` (5 newest-activity companies), `quiet`
(no activity in 30 days, or none ever), and `recentlyAdded` (5 newest).

## How it works
One `companyMaster.findMany` (excluding `deletedAt`) plus `getCompanyStats`;
totals and lists are computed in memory.

## Plans and orphan users
`totals.onTrial`, `totals.suspended`; `trialsEnding` (TRIAL ending within 7
days or already ended, soonest first); `usersWithoutCompany` (non-super-admin
logins with no company, who see no data now that `companyFilter` fails closed).

## Related
`src/lib/platform/stats.ts`, `src/app/(platform)/superadmin/page.tsx`.
