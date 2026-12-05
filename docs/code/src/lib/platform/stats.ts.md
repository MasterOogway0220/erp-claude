# src/lib/platform/stats.ts

> Usage numbers per company for the super admin console.

## Why this exists
The operator needs to see, per customer, whether the product is being used:
how many people log in, how many quotations they raise, how much they invoice,
and when anything last happened. A customer that goes quiet is a churn risk.

## What it does
- `getCompanyStats(companyIds?)` returns a `Map<companyId, CompanyStats>`:
  active and total users, employees, quotations (all time and this month),
  sales orders, purchase orders, invoices (all time and this month), invoice
  value this month, last audit-log activity, last user login. Every requested
  id is present, with zeroes when it has no data.
- `getMonthlyTrend(companyId, months = 6)`: quotations raised and invoice
  value per calendar month, oldest first, with empty months included.
- `emptyStats()`, `startOfMonth()`.

## How it works
One `groupBy` per table over `companyId`, eleven in total, run in parallel.
The cost does not grow with the number of companies (no per-company loop, no
N+1). The trend reads only the dates and amounts of the last N months for one
company and buckets them in JS.

## Domain notes
- **Quotation**: the price offer sent to a buyer. Soft-deleted ones
  (`deletedAt`) are excluded.
- **Invoice value** excludes `CANCELLED` invoices and uses `totalAmount`
  (tax included), dated by `invoiceDate`.
- **Last activity** is the newest `AuditLog` row for the company. Not every
  write is audited (see the INDEX note on two audit writers), so this can lag.

## Gotchas and constraints
- "This month" uses the server's timezone. Vercel runs UTC, so near midnight
  IST the month boundary is 5h30m off.
- Eleven parallel queries take eleven pool connections briefly; the DB cap
  is 75.
- Invoice values are summed across currencies as if all were INR.

## Related
`src/app/api/superadmin/overview/route.ts`, `companies/route.ts`, `companies/[id]/route.ts`.
