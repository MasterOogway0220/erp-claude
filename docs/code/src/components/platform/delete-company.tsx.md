# src/components/platform/delete-company.tsx

> The "Delete company" section at the bottom of the console's company page.

## Why this exists
The operator (SUPER_ADMIN) could create companies but had no way to remove one,
for example a trial that did not convert or a company created by mistake.

## What it does
`DeleteCompanySection({ company: { id, companyName } })` renders a red-bordered
panel with a Delete button. The button opens a dialog listing the effects and
asking the operator to type the company's exact name. Only then is the final
Delete enabled. On success it invalidates the `["superadmin"]` queries, shows a
toast and goes back to `/superadmin/companies`.

## How it works
Sends `DELETE /api/superadmin/companies/[id]` with `{ confirmName }`. The
server checks the name again, so the client check is only a convenience. The
dialog cannot be closed while the request is running. Server errors are shown
inside the dialog.

## Gotchas and constraints
This is a soft delete: data is kept and nothing is erased. There is no
"restore" button yet; undoing it means clearing `deletedAt` and resetting
`status` on the `CompanyMaster` row.

## Related
`src/app/api/superadmin/companies/[id]/route.ts` (DELETE),
`src/app/(platform)/superadmin/companies/[id]/page.tsx` (renders it),
`src/lib/platform/delete-company-route.test.ts`.
