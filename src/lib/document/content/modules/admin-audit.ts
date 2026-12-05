import type { ModuleDoc } from "../types";

export const doc: ModuleDoc = {
  slug: "admin-audit",
  title: "Admin and Audit Log",
  group: "Platform",
  summary:
    "A customer company's own control room: manage who can log in, and read the {{audit-log|audit log}} of who did what and when. Also home to heat-number traceability.",
  purpose: [
    "Every company using the ERP needs someone who can add staff logins, reset a password, change a role or switch off a person who has left. That is the Users tab of the Admin page.",
    "The audit log is the record of who changed what. The company works to an ISO 9001 quality process, so being able to say \"this quotation was changed by this person on this day\" matters for audits and for settling disputes.",
    "Traceability lets anyone type a {{heat|heat number}} and see the full story of that steel: which purchase order and goods receipt brought it in, its test certificate, inspections, and where it went.",
  ],
  whoUsesIt: "The company's administrator for users; management and quality for the audit log and traceability.",
  screens: [
    { name: "Admin & Audit Log: Users tab", path: "/admin", what: "List of logins with role, status and last login. Add a user, edit details or role, reset a password, deactivate." },
    { name: "Admin & Audit Log: Audit tab", path: "/admin", what: "Paged log of actions, filterable by text, action type, user and date range." },
    { name: "Traceability", path: "/admin/traceability", what: "Search by heat number to see the purchase, receipt, certificate, inspection and dispatch history of that material." },
  ],
  flow: [
    {
      title: "Add a colleague",
      plain: "Open Admin, Users, Add. Enter name, email, a password and a role. The new person can log in straight away.",
      technical: "`POST /api/admin/users`. Passwords are hashed with bcrypt; the server enforces a 12-character minimum (`MIN_PASSWORD_LENGTH` in `rbac.ts`).",
    },
    {
      title: "Someone leaves",
      plain: "Deactivate their user. Within about five minutes their open session stops working, even if they never logged out.",
      technical: "Sessions are JWTs with no server-side table; the `jwt` callback in `src/lib/auth.ts` re-reads the user every 5 minutes and blanks the token when `isActive` is false.",
    },
    {
      title: "Check who changed something",
      plain: "Open the Audit tab, filter by user, action or date, and read the entries. Many entries include the old and new values.",
    },
    {
      title: "Trace a heat number",
      plain: "Open Traceability, type the heat number stamped on the pipe, and follow its history.",
      technical: "`GET /api/traceability/[heatNo]` starts from `InventoryStock` rows with that heat and follows GRN item, GRN, purchase order and onward links.",
    },
  ],
  data: [
    { model: "User", plain: "A login: email, hashed password, role, company, active flag, last login time." },
    { model: "AuditLog", plain: "One row per recorded action: which table and record, what action, optionally which field with old and new values, who and when, and which company." },
  ],
  rules: [
    {
      plain: "Only a platform operator (super admin) can create a super admin, or edit, reset or deactivate one. A company admin cannot promote anyone to super admin.",
      technical: "`userWriteError()` in `src/lib/rbac.ts`, called by the admin and employee routes; tested by `rbac.user-write.test.ts`. The target user's current role is read from the database, never from the request.",
    },
    {
      plain: "Login is by email and password; the same email cannot be used twice across the whole system.",
    },
    {
      plain: "If writing an audit entry fails, the business action still goes ahead. A failed log line must not stop a quotation being saved or a person logging in.",
      technical: "`createAuditLog` in `src/lib/audit.ts` catches and logs its own errors.",
    },
    {
      plain: "Each entry records the company it belongs to, so a company only sees its own log.",
    },
  ],
  connections: [
    { slug: "auth", how: "The users created here are the people who log in; their role and active flag are read at login and re-checked during the session." },
    { slug: "masters", how: "The Employees master can also create or edit a linked login, under the same super admin guard." },
    { slug: "super-admin", how: "When the platform operator opens this company's workspace, that visit is written to this company's audit log." },
    { slug: "inventory", how: "Traceability starts from stock rows and their heat numbers." },
  ],
  gaps: [
    "Role-based restrictions are switched off by the owner's decision, so any logged-in user can open the admin screens and call these endpoints. Only the super admin guard above still applies.",
    "There are two audit writers in the code. Most routes use the simple one; email-sent entries come from the other, so the log is not a complete record of every email.",
    "The audit log is never pruned and grows forever.",
    "The record type is a free text label, and its spelling is not consistent between modules (for example `user` and `Quotation`).",
  ],
  technical: [
    {
      heading: "Audit writers",
      body: [
        "`src/lib/audit.ts` exports `createAuditLog({ tableName, recordId, action, fieldName?, oldValue?, newValue?, userId?, companyId? })`. `newValue` is often a JSON blob such as an item-level diff, so readers must handle both scalar and JSON shapes.",
        "`src/lib/audit/audit-logger.ts` is a richer typed helper with IP capture, used by fewer callers.",
      ],
      files: ["src/lib/audit.ts", "src/lib/audit/audit-logger.ts", "src/app/api/admin/audit-logs/route.ts"],
    },
    {
      heading: "User management",
      body: [
        "Routes: `src/app/api/admin/users/route.ts` (list, create) and `src/app/api/admin/users/[id]/route.ts` (edit, deactivate). Both call `userWriteError` before changing a role or credentials.",
        "The page `src/app/(dashboard)/admin/page.tsx` is a large client component (about 980 lines) holding both tabs.",
      ],
      files: ["src/app/api/admin/users/route.ts", "src/app/api/admin/users/[id]/route.ts", "src/app/(dashboard)/admin/page.tsx", "src/app/(dashboard)/admin/traceability/page.tsx"],
    },
  ],
};
