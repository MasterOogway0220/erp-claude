# The /document documentation site

> A password-protected, plain-language documentation site for the ERP at
> `/document`, separate from the ERP login, that never touches the database.

## Why this exists

The owner wanted one place where somebody with no technical background (a new
manager, a prospective SaaS customer's IT person, a future developer) can
understand the whole system: high-level design, low-level design, every
module, and how the code got here. `docs/code/` already explains every file,
but it is written for developers and lives in the repository. This site
presents the same knowledge as a website, plain words first, technical detail
on demand.

It is reached only by typing the URL. Nothing in the ERP links to it.

## What it does

| URL | Page |
|---|---|
| `/document` | Start here: reading path, the document chain diagram, module directory, honest status |
| `/document/system` | High-level design: clickable architecture diagram, click-to-save lifecycle, multi-company, hosting |
| `/document/system/deep` | Low-level design: request lifecycle table, auth and scoping, numbering, files, PDFs, sandbox, data model explorer |
| `/document/modules` | Index of the 22 module pages |
| `/document/modules/[slug]` | One module: summary box, then three tabs (clickable high-level design, clickable low-level design, development timeline drawn as a git graph), then the written sections folded |
| `/document/history` | Interactive development history: phases, then commits, then files |
| `/document/glossary` | Every domain and technical term used in the site |
| `POST /api/document/login` / `logout` | Password gate |
| `GET /api/document/commits/[sha]` | One commit's message and files, loaded on demand |

## How it works

### The password gate (fail closed)

- `DOCS_PASSWORD` (env) is the only secret. If it is unset, every page shows
  the form with "switched off" and login always fails: the site never opens.
- `POST /api/document/login` is a plain HTML form post (works without JS).
  `checkDocsPassword` hashes both sides with SHA-256, then `secretEquals`
  compares in constant time, so the compare leaks neither content nor length.
  A failure waits 1.2 s before answering, which slows guessing without any
  shared state (serverless instances share nothing; a real rate limit would
  need a store).
- Success sets `erp_docs_session` = `v1.<expiresAtMs>.<HMAC-SHA256>`: httpOnly,
  `secure` in production, `sameSite=lax`, 7 days. The HMAC key is
  `sha256("erp-docs-session\0" + DOCS_PASSWORD + "\0" + NEXTAUTH_SECRET)`, so
  **changing the password logs everybody out**.
- `src/app/document/layout.tsx` swaps in the password form when the cookie is
  missing or invalid. Every page also calls `docsAuthed()` and returns `null`
  when it fails, so page content is never rendered into a response for a
  visitor without the cookie, whatever the layout does.
- Post-login redirect goes only to `/document...` paths (`safeNext`), so the
  form cannot be used as an open redirect.
- `src/middleware.ts` does not match `/document`, so NextAuth never intercepts
  it. `/api/document/*` passes through the middleware's `/api/:path*` branch,
  which only sets the sandbox marker header; harmless here.
- `robots: noindex, nofollow` on every page via the layout metadata.

### Content stays server-side

All prose lives in `src/lib/document/content/` (typed TS data, see
`types.ts`) and is imported only by server components. Client components
(diagrams, history explorer, glossary popovers) receive already-rendered
nodes or plain props after the gate check. That keeps the documentation out
of the public `/_next/static` JavaScript chunks, which anyone can download.
Checked after `next build` by grepping `.next/static` for content strings.

### Prose markers

Prose strings may contain `{{id}}` / `{{id|label}}` glossary markers and
`` `code` `` spans; `rich.ts` tokenises, `components/document/rich-text.tsx`
renders. Unknown ids render as plain text; `content.test.ts` fails the build
of a test run if any marker names a missing glossary id.

### No database

Nothing here imports Prisma. The history and the data model come from JSON
snapshots committed to the repo, made by scripts:

- `scripts/document/build-history.ts [ref]` reads `git log --numstat` (Vercel
  clones shallowly, so git is never read at build or request time) and writes
  `data/history.json` (~700 KB, no diffs, no emails, max 40 files per commit,
  graphify output and lockfiles excluded).
- `scripts/document/build-schema.ts [schema-path]` parses
  `prisma/schema.prisma` into `data/schema.json`.

Milestone summaries are hand-written in `data/milestones.ts` and merged at
render time by `groupCommits`, so re-running the history script never loses
them. Commits after the last milestone appear as "Work from <date>" groups.

### Module diagrams and timelines

Each module has `content/design/<slug>.ts` beside its prose: `hld` (who uses it, what goes in and out), `lld` (real screens, API routes, library code and tables, each with file paths) and `themes` (named changes, each listing the commit hashes it covers). `design.test.ts` checks every edge, grid cell and commit hash.

The timeline (`module-timeline.ts`) takes the commits tagged with the module in `data/history.json`, puts each on the theme that claims it, and the earliest branch becomes the trunk. Commits no theme claims still appear, on dashed "Other changes, <month>" branches. `npm run build` refreshes the snapshot (`build-history.ts --merge`), so new work shows up on the next deploy without anyone editing content; writing a theme for it later turns the dashed branch into a named one.

## Gotchas and constraints

- The pages are `force-dynamic` (they read a cookie). They are cheap: no DB,
  no network.
- `history.json` is imported by `history-data.ts` only. Importing it from a
  client component would ship 700 KB to every visitor and bypass the gate.
- The snapshots were last built from `master`, which was ahead of this branch
  when the site was written; re-run both scripts after merging.
- Content describes the code as of the snapshot date. When a module changes,
  update its file in `content/modules/` in the same commit, like any other
  docs/code explainer.

## Related

`src/lib/auth/secret-equal.ts` (constant-time compare), `src/middleware.ts`
(matcher must keep excluding `/document`), `docs/code/` (the source most of
the content was derived from).
