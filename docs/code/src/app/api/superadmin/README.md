# src/app/api/superadmin/: platform operator API

Cross-company routes for the super admin console. **All of them** start with
`requireSuperAdmin()` (`src/lib/platform/guard.ts`) and deliberately do not use
`checkAccess()`, because they are not scoped to the active company.

| Route | Methods | Doc |
|---|---|---|
| `/api/superadmin/overview` | GET | [overview](./overview/route.ts.md) |
| `/api/superadmin/companies` | GET, POST | [companies](./companies/route.ts.md) |
| `/api/superadmin/companies/:id` | GET, PATCH | [company](./companies/[id]/route.ts.md) |

Writes leave an `AuditLog` row in the **customer's** company, so the customer's
own audit trail shows what the platform did.
