import type { ModuleDesign } from "../types";

export const design: ModuleDesign = {
  slug: "sandbox",
  hld: {
    nodes: [
      { id: "trainee", label: "Demo or training user", sub: "One sandbox login", kind: "person", col: 0, row: 1, plain: "One dedicated login used to demonstrate the ERP, train staff and preview changes. It can do everything an administrator can." },
      { id: "screens", label: "Every ERP screen", sub: "With an amber banner", kind: "screen", col: 1, row: 1, plain: "The sandbox user sees the normal ERP, plus a SANDBOX MODE bar saying when the data was copied and offering Reset." },
      { id: "sandbox", label: "Sandbox", sub: "Redirects to the copy", kind: "logic", col: 2, row: 1, plain: "Behind the scenes every read and write from this login goes to a separate copy of the database. No screen needs to know; real users never see sandbox changes." },
      { id: "copy", label: "Copy of the data", sub: "Tables starting sbx_", kind: "data", col: 3, row: 1, plain: "One copy of every real table, rebuilt from the real data every night or when the sandbox user presses Reset." },
      { id: "real", label: "Real data", sub: "The live business records", kind: "data", col: 3, row: 0, plain: "Only ever read, to rebuild the copy. The sandbox login can never write to it." },
      { id: "nightly", label: "Nightly refresh", sub: "Scheduled job", kind: "external", col: 2, row: 0, plain: "A scheduled job rebuilds the copy every night, so the sandbox is never more than a day behind the real data." },
      { id: "mail", label: "Emails", sub: "Never sent", kind: "output", col: 3, row: 2, plain: "When the sandbox user emails a quotation or invoice, the screen says it was sent but nothing leaves the building; the attempt is only written to the server log." },
    ],
    edges: [
      { from: "trainee", to: "screens", label: "works in" },
      { from: "screens", to: "sandbox", label: "every request goes through" },
      { from: "sandbox", to: "copy", label: "reads and writes" },
      { from: "nightly", to: "copy", label: "rebuilds" },
      { from: "real", to: "copy", label: "is copied into" },
      { from: "sandbox", to: "mail", label: "blocks" },
    ],
  },
  lld: {
    nodes: [
      { id: "login", label: "Sandbox session", sub: "User.isSandbox in the JWT", kind: "logic", col: 0, row: 1, plain: "The demo login is a normal user with a sandbox flag. Login bookkeeping (last login, login audit entry) is skipped so it leaves no trace in real records.", technical: "Carried in the token by `src/lib/auth.ts`; identity checks always read the real user table through `realPrisma`. Seeded by `prisma/seed-sandbox-user.ts`.", files: ["src/lib/auth.ts", "prisma/seed-sandbox-user.ts"] },
      { id: "mw", label: "middleware.ts", sub: "marks the request", kind: "logic", col: 1, row: 0, plain: "Removes any sandbox marker a browser tries to send, and adds it only when the verified session is the sandbox login.", technical: "Header `x-erp-sandbox` (`SANDBOX_HEADER`), set by `markSandboxHeaders()`.", files: ["src/middleware.ts", "src/lib/sandbox/headers.ts"] },
      { id: "ctx", label: "currentSandbox()", sub: "context.ts", kind: "logic", col: 1, row: 1, plain: "Reads the marker for the current request so the database layer knows which copy to use.", files: ["src/lib/sandbox/context.ts"] },
      { id: "backstop", label: "sandboxUnrouted()", sub: "in checkAccess", kind: "logic", col: 1, row: 2, plain: "If a sandbox session somehow arrives without the marker, the request is refused instead of being allowed near real tables.", technical: "`checkAccess` and `checkAuth` return 500 in that case.", files: ["src/lib/rbac.ts"] },
      { id: "router", label: "routedClient()", sub: "router.ts", kind: "logic", col: 2, row: 1, plain: "The `prisma` client every route imports. On each call it picks the real database client or the sandbox one.", files: ["src/lib/sandbox/router.ts", "src/lib/prisma.ts"] },
      { id: "adapter", label: "sandboxAdapter() and toSandboxSql()", sub: "adapter.ts, rewrite.ts", kind: "logic", col: 3, row: 1, plain: "Rewrites every table name in every SQL statement to its `sbx_` copy, and throws if a statement would still name a real table.", technical: "`toSandboxSql()` then `assertNoRealTables()`; table list from `MODEL_TABLES`.", files: ["src/lib/sandbox/adapter.ts", "src/lib/sandbox/rewrite.ts", "src/lib/sandbox/tables.ts"] },
      { id: "sbx", label: "sbx_* tables", sub: "copies", kind: "data", col: 4, row: 1, plain: "Not part of the normal schema; created by the refresh code. `prisma db push` would see them as drift and offer to drop them, which is why the repo applies hand-written migrations." },
      { id: "refresh", label: "refreshSandboxCopy()", sub: "refresh.ts", kind: "logic", col: 3, row: 2, plain: "Rebuilds every copy from the real tables, reading without taking locks on real rows. Only one refresh can run at a time.", technical: "`refreshStatements()` builds the SQL; `RefreshBusyError` when one is already running; `lastRefreshAt()` feeds the banner.", files: ["src/lib/sandbox/refresh.ts"] },
      { id: "resetApi", label: "GET, POST /api/sandbox", sub: "status, Reset", kind: "api", col: 2, row: 3, plain: "Reset for the sandbox user: at most once every two minutes (429), and 409 if a refresh is already running.", files: ["src/app/api/sandbox/route.ts"] },
      { id: "cron", label: "GET /api/cron/sandbox-refresh", sub: "nightly", kind: "api", col: 3, row: 3, plain: "The nightly rebuild, called by the scheduler. Refuses any caller without the cron secret.", files: ["src/app/api/cron/sandbox-refresh/route.ts"] },
      { id: "banner", label: "Sandbox banner", sub: "top of every screen", kind: "screen", col: 1, row: 3, plain: "Amber bar with the copy time and the Reset button.", files: ["src/components/layout/sandbox-banner.tsx"] },
      { id: "mailer", label: "mailer()", sub: "mailer.ts", kind: "logic", col: 2, row: 0, plain: "For sandbox requests, sending an email is replaced by a log line, so a demo can never email a real customer.", technical: "Logs `[SANDBOX] blocked email`.", files: ["src/lib/mailer.ts"] },
    ],
    edges: [
      { from: "login", to: "mw", label: "verified token read by" },
      { from: "mw", to: "ctx", label: "marker read by" },
      { from: "login", to: "backstop", label: "checked by" },
      { from: "ctx", to: "router", label: "chooses client in" },
      { from: "ctx", to: "mailer", label: "tells" },
      { from: "router", to: "adapter", label: "sandbox calls go through" },
      { from: "adapter", to: "sbx", label: "reads and writes" },
      { from: "refresh", to: "sbx", label: "rebuilds" },
      { from: "resetApi", to: "refresh", label: "runs" },
      { from: "cron", to: "refresh", label: "runs nightly" },
      { from: "banner", to: "resetApi", label: "Reset calls" },
    ],
  },
  themes: [
    {
      id: "first-build",
      title: "A safe demo login",
      summary: "A demo login was built that has full admin powers but whose every database statement is redirected to copy tables, with emails blocked and a nightly refresh. A follow-up fixed the seed script that creates the login.",
      commits: ["79bd9a98f1", "487b6b8290"],
    },
    {
      id: "preview",
      title: "Previewing changes on the sandbox first",
      summary: "Fixes from the 3 October meeting were shown only to the sandbox login so the owner could try them safely. Once approved they were switched on for every user.",
      commits: ["1cef3b89fb", "36be33867f"],
    },
    {
      id: "security",
      title: "Security reviews",
      summary: "Security reviews in October and November touched the sandbox paths while scoping lookups by company and removing a file that held database credentials from the repository.",
      commits: ["b2682c186f", "f2fc4ebe9d"],
    },
    {
      id: "docs",
      title: "Documentation",
      summary: "This documentation was added, describing how the sandbox isolation works.",
      commits: ["99c1649159"],
    },
  ],
};
