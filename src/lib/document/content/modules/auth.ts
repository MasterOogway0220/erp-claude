import type { ModuleDoc } from "../types";

export const doc: ModuleDoc = {
  slug: "auth",
  title: "Login, Security and Company Separation",
  group: "Platform",
  summary:
    "How people sign in (password plus an optional emailed code), how long they stay signed in, what they are allowed to do, and how each company's data is kept apart.",
  purpose: [
    "Everyone signs in with their work email and a password. If two-step login ({{2FA}}) is switched on, staff in roles such as sales, accounts and stores also receive a six-digit {{OTP|one-time code}} by email and type it in.",
    "Once signed in, a person stays signed in on that browser for up to 30 days of inactivity, so a sales rep out on site for a week is not locked out. Deactivating someone in the ERP ends their session within about five minutes.",
    "Each person belongs to one company ({{tenant}}). Every list and every document the ERP shows is filtered to that company, so a customer of the product never sees another customer's records.",
    "Honest status: the detailed per-role permissions that once limited, for example, purchase staff to purchase screens were switched off by the owner on 16 July 2026. Today any logged-in user of a company can use every module that company has. The protections that still apply are the login itself, the company filter, the super admin guard, and (since December 2026) the company's plan.",
  ],
  whoUsesIt: "Everyone, every time they sign in. Administrators when they add users or change passwords.",
  screens: [
    { name: "Login", path: "/login", what: "Email and password; if a code is required, a second step asks for the 6-digit code sent by email." },
    { name: "Super admin login", path: "/superadmin/login", what: "Separate sign-in page for the platform operator." },
    { name: "Change password", path: "(top bar user menu)", what: "Change your own password; minimum 12 characters." },
  ],
  flow: [
    {
      title: "Step 1: email and password",
      plain: "The login screen first checks the email and password. A wrong email, a deactivated account and a wrong password all give the same message, so nobody can use the screen to find out which emails exist.",
      technical: "`POST /api/auth/otp/request` verifies the password and, if `otpRequiredFor(role)` is true, emails a code. Returns the same 401 for every failure.",
    },
    {
      title: "Step 2: emailed code (only if switched on)",
      plain: "If two-step login is on and your role needs it, a six-digit code arrives by email. It is valid for 10 minutes, allows 5 wrong tries, and a new one can be requested after 60 seconds. Admins and the super admin are exempt, so they can still get in if email itself is broken.",
      technical: "Controlled by `OTP_ENABLED` (only the exact string `\"true\"` turns it on; read on every request so it works as a kill switch). Rules live in `src/lib/auth/otp-policy.ts`. The code is checked again inside NextAuth's `authorize()`, so posting straight to the credentials endpoint cannot skip it.",
    },
    {
      title: "Signed in",
      plain: "The ERP records the login time and writes a login entry in the audit log, then opens the dashboard.",
      technical: "NextAuth credentials provider with the JWT strategy. The token carries user id, role, company, module grants and the sandbox flag. Pages are protected by `src/middleware.ts`; API routes check the session themselves through `checkAccess()`.",
    },
    {
      title: "While you work",
      plain: "Every five minutes the ERP quietly re-checks your account. If you were deactivated, your role changed, or your company was suspended, the change takes effect then. A brief database hiccup during that check does not log you out.",
      technical: "The `jwt` callback in `src/lib/auth.ts` re-reads the user through `realPrisma` every 5 minutes (`REVERIFY_INTERVAL_MS`); on a database error it backs off about a minute instead of blanking the token.",
    },
    {
      title: "When the database is down",
      plain: "If the database cannot be reached, the login screen says so, instead of wrongly telling people their password is wrong.",
      technical: "`src/lib/auth/db-down.ts` distinguishes an outage from bad credentials. It exists because outages twice led to hours of needless password resets.",
    },
  ],
  data: [
    { model: "User", plain: "The login: email, bcrypt-hashed password, role, company, active flag, last login, sandbox flag." },
    { model: "EmailOtp", plain: "A pending login code: hashed code, expiry, attempts used." },
    { model: "EmployeeMaster.moduleAccess", plain: "A list of modules granted to an employee. Still collected on the Employees screen, but it no longer decides anything." },
    { model: "AuditLog", plain: "Gets a LOGIN entry on every successful sign-in." },
  ],
  rules: [
    {
      plain: "Roles are SUPER_ADMIN (the platform operator), ADMIN (a company's administrator), SALES, PURCHASE, QC, STORES, ACCOUNTS and MANAGEMENT.",
    },
    {
      plain: "Only a super admin can create or edit a super admin. This is the one role rule that is still enforced, because without it a company admin could take over the operator account.",
      technical: "`userWriteError()` in `src/lib/rbac.ts`, tested by `rbac.user-write.test.ts`.",
    },
    {
      plain: "Every data query is filtered to the person's company. A super admin works inside whichever company they last opened from the console.",
      technical: "`checkAccess()` resolves `companyId` via `getActiveCompanyId()`; routes spread `companyFilter(companyId)` into their `where`. For a SUPER_ADMIN the company comes from the `activeCompanyId` cookie.",
    },
    {
      plain: "A person with no company sees no data at all. Until 5 December 2026 the opposite was true: no company meant no filter, which would have shown every company's records.",
      technical: "`companyFilter(null)` now returns a filter matching the sentinel `__no_company__` instead of `{}`.",
    },
    {
      plain: "Catalogue data (product specifications, sizes and similar steel reference tables) is deliberately shared by all companies, because the steel is the same whoever sells it.",
    },
    {
      plain: "Passwords must be at least 12 characters, checked on the server.",
    },
  ],
  connections: [
    { slug: "admin-audit", how: "Users are created and deactivated on the Admin page; logins are written to the audit log." },
    { slug: "super-admin", how: "The operator's role and active-company cookie decide which company every screen shows; plans can suspend a company or remove modules." },
    { slug: "sandbox", how: "The sandbox flag in the session reroutes the demo login to copy tables." },
    { slug: "pdfs", how: "Login codes are sent through the same email sender as quotations and invoices." },
  ],
  gaps: [
    "Role-based permissions are switched off by the owner's decision (16 July 2026). Screens and API calls that look like they need, say, an approval role only check that you are logged in. The original role matrix is kept in the code so it can be restored.",
    "Company separation is enforced query by query in each route, not by the database. Hardening is in progress: a central safeguard for the 58 company-owned tables and a two-company leak test are planned (see the Super Admin page).",
    "Two-step login sends codes only by email; admins are exempt so that a broken mail server cannot lock everyone out. An authenticator app would close that gap.",
    "Sessions cannot be revoked instantly. A lost laptop with an open session works until the account is deactivated and the next five-minute check runs.",
    "Some reference data used by every company (transporters, financial years) is still shared rather than per company.",
  ],
  technical: [
    {
      heading: "Session lifetime",
      body: [
        "NextAuth `maxAge` is 30 days and sliding. When `OTP_ENABLED` is on, an absolute 24-hour cap from `loginAt` also applies (`SESSION_ABSOLUTE_MS`); expiry blanks the token (`{}`), which reads as signed out everywhere.",
        "The `session` callback returns `{}` for a blanked token rather than `{ user: undefined }`, because the latter is truthy and crashes at `session.user.id`.",
      ],
      files: ["src/lib/auth.ts", "src/lib/auth/otp-policy.ts", "src/lib/auth/otp.ts", "src/lib/auth/db-down.ts"],
    },
    {
      heading: "Access gate",
      body: [
        "`checkAccess(module, action)` in `src/lib/rbac.ts`: 401 without a session, a sandbox backstop, company resolution, and (since December 2026) a 403 when the module is not in the company's plan. The `MODULE_ACCESS` role matrix is retained as a type source and restore path, not as current behaviour.",
        "`src/middleware.ts` protects page routes (every top-level folder under `src/app/(dashboard)` must be in its matcher) and marks API requests for the sandbox. API routes do their own authentication.",
      ],
      files: ["src/lib/rbac.ts", "src/middleware.ts", "src/lib/access/module-access.ts", "src/app/api/auth/otp/request/route.ts", "src/app/api/auth/change-password/route.ts"],
    },
  ],
};
