# PROGRESS

State that outlives the session. Newest entry on top. Keep the top 40 lines current (printed at session start).

## Now
- Goal: turn the ERP into a sellable SaaS; build the platform console at /superadmin (spec: docs/specs/platform-admin.md)
- Branch: master (solo dev, direct commits)
- Done-condition: phase acceptance in the spec
- Next step: fix findings from the by-id route isolation audit (Phase 4); docs site at /document being built by a separate agent in a worktree
- Blocked on: nothing. Migrations 120000-150000 applied to live DB and master pushed (f8b1dba) on 2026-12-05

## Log
- 2026-12-08 · /document module pages rebuilt around diagrams: per module a clickable high-level design, a clickable low-level design (real routes/files/tables) and a git-graph timeline (first build as trunk, named change themes as dated branches, unthemed commits on dashed "Other changes" branches); written sections folded. 22 design files (content/design/*.ts) written by 4 parallel agents against the code, every commit of every module themed. `npm run build` now refreshes history.json (`build-history.ts --merge`, never fails the build). Prod DOCS_PASSWORD set and redeployed · success (local) · vitest 127/127 document tests, tsc clean, all 22 module pages render (curl + Playwright 1440/375) · agents found stale prose in 12 module docs (list in session report), not yet fixed; possible bug: PO acceptance issued from the detail page raises no Quality/warehouse alerts (only /finalize does)
- 2026-12-06 · Delete company (soft delete, type-name confirm, audited) in the console; super admin login lands on /superadmin and entering the console clears the active company; deleted companies hidden from the switcher; orphan /tenders list page removed (buttons go to Quotations). BoardUI redesign reverted at the owner's request (backup outside repo) · success (local) · vitest 536 pass, tsc clean · not clicked through in a browser
- 2026-12-05 · SECURITY: /superadmin/login signed company users in to their company (broken client-side sign-out); now refused server-side (portal: platform), non-operators get 404 on /superadmin, signed-out /superadmin goes to its own sign-in, console link removed from /login; scripts/set-super-admin.ts · success (local) · vitest +3, build ok, curl redirects ok · super admin account not yet created (user runs script)
- 2026-12-05 · Deployed: migrations 120000/130000/140000/150000 applied by user (prisma migrate deploy), master pushed to origin (f8b1dba) · success · local smoke after migrate ok · production not yet clicked through; sandbox sbx_ tables get new columns at nightly refresh
- 2026-12-05 · Per-company catalog masters + Excel import (7 catalogs), NPipe shared catalog unchanged (pinned by tests) · success (local) · vitest 530 pass, build ok, no lint delta · migration 20261205150000 NOT applied; import UI not clicked through (needs migration)
- 2026-12-05 · Document numbers unique per company; onboarded companies get own counters (QTN prefix), never the legacy one; NPipe numbering pinned by test · success (local) · migration 20261205140000 NOT applied
- 2026-12-05 · Company login links (/c/<slug>/login + custom domain), PDF branding reverted (NPipe formats frozen) · success (local) · tsc clean, vitest 507 pass, build ok, /login unchanged (curl) · migration 20261205130000 NOT applied; company page untested in browser (needs column); custom domain untested live
- 2026-12-05 · Phase 4 IDOR fixes across ~45 handlers (3 parallel agents) + company delete SUPER_ADMIN only · success (local) · tsc clean, vitest 461 pass, next build ok · not pushed
- 2026-12-05 · Phase 2 plans + company branding UI + first Phase 4 fixes · success (local) · tsc clean, no new lint errors, vitest 440 pass · migration written, NOT applied; nothing pushed; signed-in flows not clicked through (live DB lacks the new columns)
- 2026-12-05 · Phase 1 platform console · success · tsc (source clean), eslint clean, vitest 425 pass incl. 10 new, next build ok, curl signed-out 401/307 · signed-in pages not yet clicked through in a browser (needs operator login)
