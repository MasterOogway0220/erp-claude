import type { ModuleDoc } from "../types";

export const doc: ModuleDoc = {
  slug: "super-admin",
  title: "Super Admin Console (SaaS)",
  group: "Platform",
  summary:
    "The platform operator's console for running the ERP as a product sold to many companies: onboard a customer, watch usage, and step into any customer's workspace to help them.",
  purpose: [
    "The ERP started as a system for one company, NPS Piping (NPipe), and is now being offered as a hosted product ({{SaaS}}) to other piping and tubular traders. Each customer company is a {{tenant}}: its staff only ever see their own company's data.",
    "Someone has to run the platform itself: set up new customers, see which ones are actively using it and which have gone quiet, and open a customer's workspace when they need support. That person is the {{super-admin|super admin}}, and this console at `/superadmin` is their home.",
    "The console was added on 5 December 2026 and replaced an older single page that only let the super admin pick which company to work in. The same day, company plans (trial, user limit, which modules a customer gets), per-company brand colour and stricter data separation were added on top.",
  ],
  whoUsesIt: "Only the platform operator (role SUPER_ADMIN). Customers never see it; their own administrator uses the Admin page inside their company instead.",
  screens: [
    { name: "Overview", path: "/superadmin", what: "Totals across the platform (companies, active users, quotations this month, invoiced this month), a Recently active list and a Gone quiet list of companies with no activity for 30 days." },
    { name: "Companies", path: "/superadmin/companies", what: "Search customers by name, GST number, city or email. Each row shows usage and has an Open dashboard button." },
    { name: "Onboard a company", path: "/superadmin/companies/new", what: "Create the customer company and its first administrator login in one step, and choose its plan: a user limit (default 5) and which modules it gets (default all). New companies start on a one-month trial." },
    { name: "Company detail", path: "/superadmin/companies/:id", what: "Header with name, type, location, GSTIN and customer-since date; tiles for active users, quotations, orders and invoiced this month; a six-month trend; the 15 latest audit events; the user list (read-only); plan controls (status, trial end, user limit, modules); Edit details and Open dashboard." },
    { name: "Super admin login", path: "/superadmin/login", what: "A separate sign-in page for the operator." },
  ],
  flow: [
    {
      title: "Onboard a new customer",
      plain: "Fill in the company's details and the name, email and password of their first administrator. Both are created together: if anything fails, neither is saved. That administrator can then log in and add their own staff.",
      technical: "`POST /api/superadmin/companies`, validated by `createCompanySchema` (zod). `CompanyMaster` and an ADMIN `User` are created in one `$transaction`, then a CREATE audit row is written in the new company. A taken email returns 409.",
    },
    {
      title: "Watch usage",
      plain: "The overview and company list show, per customer: users, quotations (all time and this month), orders, purchase orders, invoices and invoice value this month, and when anything last happened. A customer that has gone quiet is a risk of losing them.",
      technical: "`getCompanyStats()` in `src/lib/platform/stats.ts` runs one `groupBy` per table over `companyId` (eleven in parallel), so cost does not grow with the number of companies.",
    },
    {
      title: "Open a customer's dashboard",
      plain: "Open dashboard takes the operator into that customer's ERP exactly as their staff see it, to investigate a problem or help. The visit is recorded in the customer's own audit log, so the customer can see when the operator came in.",
      technical: "Calls `POST /api/company/switch`, which writes a `PlatformAccess` LOGIN audit row in that company and sets the httpOnly `activeCompanyId` cookie for 24 hours. `getActiveCompanyId()` in `rbac.ts` reads that cookie for a SUPER_ADMIN.",
    },
    {
      title: "Change a customer's plan",
      plain: "From the company page the operator can mark a customer Trial, Active or Suspended, set or extend the trial end date, change the user limit and tick which modules they get. A suspended company, or one whose trial has ended, cannot log in; staff already signed in are signed out within about five minutes and the login page explains why. Modules outside the plan disappear from the sidebar and their screens refuse to load data.",
      technical: "`PATCH /api/superadmin/companies/:id/plan` (`updatePlanSchema`), audited in the customer's company. Enforcement: `authorize()` and the 5-minute re-verify in `src/lib/auth.ts` refuse suspended companies and ended trials; `checkAccess()` in `rbac.ts` returns 403 for a module outside `enabledModules`. Lowering the user limit disables nobody; it only blocks new and re-activated users.",
    },
    {
      title: "Edit a customer's details",
      plain: "From the company page, Edit details changes the company's name, address, tax and contact information. Users are not edited here; the customer manages their own staff.",
      technical: "`PATCH /api/superadmin/companies/:id` with only the changed fields (`updateCompanySchema`).",
    },
  ],
  data: [
    { model: "CompanyMaster", plain: "One row per customer company: name, address, GSTIN, contact details, logo, and the plan fields: status (Trial, Active, Suspended), trial end date, user limit, enabled modules and brand colour. Soft-deleted companies are hidden from the console." },
    { model: "User", plain: "The first administrator is created here with role ADMIN and linked to the new company." },
    { model: "AuditLog", plain: "Read for \"last activity\"; written when a company is created and every time the operator enters a company." },
  ],
  rules: [
    {
      plain: "Every console page and every console API call checks, on the server, that the person is a super admin. Anyone else gets refused.",
      technical: "`requireSuperAdmin()` in `src/lib/platform/guard.ts`: 401 without a session, 403 for any other role. The `(platform)` layout makes the same check for pages.",
    },
    {
      plain: "The demo sandbox login is refused even if it has the super admin role, because sandbox data is a separate copy the console is not designed for.",
    },
    {
      plain: "A newly onboarded company starts empty: no masters, no terms templates, no number sequences. Document numbers start from 1 the first time each document type is used.",
    },
    {
      plain: "Once inside a customer's workspace the operator has full write access. There is no read-only \"view as\" mode yet.",
    },
  ],
  connections: [
    { slug: "auth", how: "Uses the same login system; the super admin role and the active-company cookie decide which company's data every other screen shows." },
    { slug: "admin-audit", how: "Entering a company writes to that company's audit log; customers manage their own users from their Admin page." },
    { slug: "numbering", how: "A new company's document counters are created on first use." },
    { slug: "sandbox", how: "Sandbox sessions are refused by the console guard." },
  ],
  gaps: [
    "The work is planned in five phases (see `docs/specs/platform-admin.md`). As of 5 December 2026: Phase 1, the console, is built.",
    "Phase 2, plans (status, trial, user limit, modules), is built in code but its database change (migration `20261205120000_company_plan_and_branding`) had not yet been applied to the live database. The deploy order matters: the migration must be applied before this code goes live.",
    "Phase 3, branding: a company's brand colour and logo now show in its workspace (accent colour and sidebar logo). Putting the customer's own logo and name on printed PDFs in place of NPipe's is still pending.",
    "Phase 4, data separation hardening, is in progress. Done: a query with no company now matches nothing instead of everything, users can no longer be created without a company, and the company master is limited to the caller's own company. Still to do: an audit of every by-id route, a central safeguard that adds the company to queries on the 58 company-owned tables, a two-company leak test, and moving data still shared between companies (transporters, financial years) under each company.",
    "Phase 5, monitoring and support, is planned, not built: a read-only view-as mode, a platform audit screen, an error and health view, and resetting a customer admin's password.",
    "Usage figures use the server clock (UTC), so \"this month\" is five and a half hours off India time near midnight, and invoice values in different currencies are added together as if they were rupees.",
  ],
  technical: [
    {
      heading: "Structure",
      body: [
        "Pages live in the `(platform)` route group (not in the URL) under `/superadmin`, with their own layout separate from the tenant `(dashboard)` layout.",
        "API routes: `/api/superadmin/overview`, `/api/superadmin/companies` (GET search, POST onboard), `/api/superadmin/companies/[id]` (GET detail with trend, PATCH edit), `/api/superadmin/companies/[id]/plan` (PATCH plan). All start with `requireSuperAdmin()` rather than `checkAccess()`, because `checkAccess` would scope to whichever company the operator last opened.",
        "Middleware sends a super admin with no active company to `/superadmin` from any tenant URL.",
      ],
      files: [
        "docs/specs/platform-admin.md",
        "src/lib/platform/guard.ts",
        "src/lib/platform/stats.ts",
        "src/lib/platform/schemas.ts",
        "src/app/api/superadmin/companies/route.ts",
        "src/app/api/superadmin/companies/[id]/plan/route.ts",
        "src/components/layout/company-brand.tsx",
        "src/app/api/company/switch/route.ts",
        "src/app/(platform)/layout.tsx",
      ],
    },
  ],
};
