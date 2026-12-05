import type { ModuleDoc } from "../types";

export const doc: ModuleDoc = {
  slug: "sandbox",
  title: "Sandbox Login (demo and training)",
  group: "Platform",
  summary:
    "A special demo login that can do everything an admin can, on a copy of the real data, without changing anything real or being seen by anyone else.",
  purpose: [
    "The owner wanted a way to demonstrate the ERP and train staff on realistic data, where the trainee can create, edit, delete and even send documents, with zero risk to the live business records.",
    "The {{sandbox}} login does exactly that. Every screen behaves normally, but behind the scenes everything it reads and writes goes to a separate copy of the database tables. Real users never see sandbox changes, and the sandbox user cannot touch real records.",
    "The copy is refreshed every night from the real data, and the sandbox user can press Reset at any time to start over with a fresh copy.",
  ],
  whoUsesIt: "One dedicated demo login (Akash, `akash.sandbox@demo.local`) used for demonstrations, training and previewing changes.",
  screens: [
    { name: "Sandbox banner", path: "(top of every screen)", what: "An amber SANDBOX MODE bar shown only to the sandbox login, saying when the data was copied and offering Reset Sandbox." },
    { name: "All ERP screens", path: "/", what: "The sandbox user sees every module exactly as an administrator does." },
  ],
  flow: [
    {
      title: "Log in as the sandbox user",
      plain: "The sandbox login signs in on the normal login page. The usual login bookkeeping (last login time, login audit entry) is skipped, so it leaves no trace in the real records.",
      technical: "`User.isSandbox = true` is carried in the JWT by `src/lib/auth.ts`.",
    },
    {
      title: "Every request is redirected to the copy",
      plain: "Each time a sandbox screen talks to the server, the request is marked as sandbox. The database layer then sends its queries to the copy tables, whose names start with `sbx_`. No individual screen needs to know.",
      technical: "`src/middleware.ts` strips any client-sent `x-erp-sandbox` header and sets it only from a verified token. The exported `prisma` client (`src/lib/sandbox/router.ts`) picks the real or sandbox client per call; the sandbox client's adapter rewrites every table name to `sbx_<name>` and refuses any statement that still names a real table.",
    },
    {
      title: "Emails are not sent",
      plain: "If the sandbox user emails a quotation or invoice, the screen reports success but nothing actually leaves the building; the attempt is only written to the server log.",
      technical: "`mailer()` in `src/lib/mailer.ts` replaces `sendMail` for sandbox requests and logs `[SANDBOX] blocked email`.",
    },
    {
      title: "Reset or nightly refresh",
      plain: "Reset Sandbox rebuilds the copy from the real data now, throwing away the sandbox user's changes. It can be used at most once every two minutes. The same rebuild runs automatically every night.",
      technical: "`POST /api/sandbox` (sandbox users only; 429 within the cooldown, 409 if a refresh is running) and the `/api/cron/sandbox-refresh` cron, which needs `CRON_SECRET`. `refresh.ts` reads the real tables under READ COMMITTED so it takes no locks on real rows.",
    },
  ],
  data: [
    { model: "User.isSandbox", plain: "The flag that marks the demo login." },
    { model: "sbx_* tables", plain: "One copy of every real table, rebuilt on each refresh. Not part of the normal schema; created by the refresh code." },
  ],
  rules: [
    {
      plain: "A sandbox request that somehow arrives without the sandbox marker is refused with an error rather than allowed to touch real tables.",
      technical: "`checkAccess`/`checkAuth` return 500 for a sandbox session on an unmarked request (`sandboxUnrouted`).",
    },
    {
      plain: "Shared caches are bypassed for the sandbox, so sandbox rows can never be shown to real users from a cache.",
    },
    {
      plain: "The super admin console refuses sandbox sessions.",
    },
  ],
  connections: [
    { slug: "auth", how: "The sandbox flag rides in the login session; identity checks always read the real user table." },
    { slug: "super-admin", how: "Platform routes refuse sandbox sessions." },
    { slug: "pdfs", how: "Email sending is faked for the sandbox user." },
  ],
  gaps: [
    "The copy is a snapshot: the sandbox user sees real data as it was at the last refresh, up to a day old.",
    "After a database change that adds a column, the copies keep the old structure until the next refresh, and sandbox screens using that column fail until then. A Reset fixes it.",
    "A Reset takes a few seconds, during which sandbox screens briefly fail.",
  ],
  technical: [
    {
      heading: "How the isolation works",
      body: [
        "Five layers: login flag in the JWT, middleware header marking, per-call client routing, SQL table renaming with a refuse-if-real guard, and the copy rebuild. Side channels outside the database (mail, the master-data cache) are handled where they live.",
        "Verified end to end by `e2e/sandbox.e2e.ts`, which checksums every real table and checks MariaDB's general log to confirm every write names only `sbx_` tables.",
        "`prisma db push` against the live database sees the `sbx_*` tables as drift and offers to drop them; the repo uses hand-written SQL plus `migrate deploy`, which ignores them.",
      ],
      files: [
        "src/lib/sandbox/router.ts",
        "src/lib/sandbox/rewrite.ts",
        "src/lib/sandbox/adapter.ts",
        "src/lib/sandbox/refresh.ts",
        "src/lib/sandbox/headers.ts",
        "src/app/api/sandbox/route.ts",
        "src/components/layout/sandbox-banner.tsx",
      ],
    },
  ],
};
