# Spec: SaaS platform console (super admin)

## Objective
The ERP is our product, sold to many companies. NPipe (NPS Piping) was the first
customer. The operator (`SUPER_ADMIN`) runs the platform from `/superadmin`:
onboard companies, watch usage, and open any company's dashboard to support them.

## Non-goals
- No changes to a customer's own admin panel (`/admin`) or employee flows.
- No per-customer layouts. Customers choose only a **brand colour** and **logo**;
  every component and screen stays the same.
- No self-signup or online payments yet.

## Phases

### Phase 1: Console (DONE 2026-12-05, no schema change)
- Own layout under the `(platform)` route group, with the role checked on the server.
- Overview: totals, recently active, gone quiet (30 days).
- Companies: search by name, GST, city or email; usage per company; Open dashboard.
- Onboard: company and first admin created in one transaction.
- Company detail: KPIs, 6-month trend, users, recent activity, edit details.
- Entering a company is audited in that company's log.

### Phase 2: Lifecycle and module access (BUILT 2026-12-05, migration not yet applied)
`CompanyMaster` gains:
- `status` enum `TRIAL | ACTIVE | SUSPENDED` (default `ACTIVE`), `trialEndsAt DateTime?`
- `enabledModules Json?` (null = all modules), `maxUsers Int?`
- `brandColor String?` (hex)

Enforcement:
- Suspended: login refused for that company's users (check in `src/lib/auth.ts` authorize + session re-verify).
- Modules: sidebar hides modules that are off, and `checkAccess()` returns 403 for them.
- User cap: the user-create route refuses beyond `maxUsers`.

Console: status badge and Suspend/Reactivate, module checkboxes, user limit, trial end.

### Phase 3: Branding (UI part BUILT 2026-12-05; PDFs pending)
- The customer picks a brand colour and uploads a logo (logo field `companyLogoUrl` already exists).
- Colour is applied by overriding the `--primary` CSS variable at the tenant layout; logo replaces
  the sidebar logo and the PDF header logo. All hard-coded NPipe logos and names are replaced by
  the company's own.

### Phase 4: Data separation hardening (IN PROGRESS)
Done: `companyFilter` fails closed; users can no longer be created without a
company; company master GET/PATCH/DELETE and list scoped to the caller's own
company. Audit of all 121 by-id API routes done 2026-12-05: ~45 unscoped
handlers fixed with `src/lib/access/owned.ts` (owned lookups, 404 for foreign
ids, foreign-id checks on create routes, shared loaders take companyId).
Company delete is SUPER_ADMIN only.
Remaining: `TransporterMaster` has no companyId; `/api/quality/mtc` list/create
unscoped (MTCDocument has no companyId); NCRs created from stock carry no
companyId; document numbers globally unique (decided: make them unique per
company); shared catalog masters (decided: per-company masters with Excel upload).

- `companyFilter(null)` currently returns `{}` (no filter). Make tenant routes fail closed when a
  non-operator has no company.
- Central Prisma extension that injects `companyId` on the 58 company-owned models.
- Cross-tenant test: two companies, every list and detail route, zero leakage.
- Move customer data that is currently shared (Transporter, FinancialYear) under each company.
These touch tenant code paths, so each change is shipped separately and checked against NPipe data.

### Phase 5: Monitoring and support
Read-only "view as" mode, platform audit log screen, error and health view, reset customer admin password.

## Acceptance (Phase 1)
- Signed out: `/api/superadmin/*` returns 401 and `/superadmin` redirects to login.
- Tenant ADMIN: `/api/superadmin/*` returns 403, and `/superadmin` redirects to `/`.
- POST with a used admin email returns 409 and creates no company.
- Open dashboard lands on `/` scoped to that company, and its audit log shows a `PlatformAccess` row.

## Deploy checklist (Phase 2 onward)
1. Before deploying, find logins without a company (they will see no data):
   `SELECT email, role FROM User WHERE companyId IS NULL AND role <> 'SUPER_ADMIN' AND isSandbox = 0;`
   Assign each to its company: `UPDATE User SET companyId = '<id>' WHERE email = '<email>';`
2. Apply `prisma/migrations/20261205120000_company_plan_and_branding/migration.sql`
   (`npx prisma migrate deploy`), and the same ALTER on `sbx_CompanyMaster` (or trigger a sandbox refresh).
3. Upload NPipe's logo on its Company master if it is not set; the sidebar no longer falls back to the NPipe logo file.
4. Deploy the code.
