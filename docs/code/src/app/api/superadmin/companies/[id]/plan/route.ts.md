# src/app/api/superadmin/companies/[id]/plan/route.ts

> PATCH `/api/superadmin/companies/:id/plan`: change a customer's plan.

## What it does
Body (any subset, validated by `updatePlanSchema`): `status`
(TRIAL / ACTIVE / SUSPENDED), `trialEndsAt` (ISO string or null), `maxUsers`
(int or null = unlimited), `modules` (keys or null = every module). Moving to
TRIAL with no end date gives a fresh one-month trial. Audited in the
customer's company (STATUS_CHANGE when the status changes, else UPDATE).

## Gotchas and constraints
Signed-in users pick the change up at their next session re-verify (at most 5
minutes); new logins immediately. Lowering `maxUsers` below the current count
disables nobody; it only blocks new and re-activated users.

## Related
`src/lib/platform/schemas.ts`, `src/lib/platform/modules.ts`, the console company page.
