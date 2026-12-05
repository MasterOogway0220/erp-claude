# PROGRESS

State that outlives the session. Newest entry on top. Keep the top 40 lines current (printed at session start).

## Now
- Goal: turn the ERP into a sellable SaaS; build the platform console at /superadmin (spec: docs/specs/platform-admin.md)
- Branch: master (solo dev, direct commits)
- Done-condition: phase acceptance in the spec
- Next step: fix findings from the by-id route isolation audit (Phase 4); docs site at /document being built by a separate agent in a worktree
- Blocked on: nothing. Migrations 120000-150000 applied to live DB and master pushed (f8b1dba) on 2026-12-05

## Log
- 2026-12-05 · Deployed: migrations 120000/130000/140000/150000 applied by user (prisma migrate deploy), master pushed to origin (f8b1dba) · success · local smoke after migrate ok · production not yet clicked through; sandbox sbx_ tables get new columns at nightly refresh
- 2026-12-05 · Per-company catalog masters + Excel import (7 catalogs), NPipe shared catalog unchanged (pinned by tests) · success (local) · vitest 530 pass, build ok, no lint delta · migration 20261205150000 NOT applied; import UI not clicked through (needs migration)
- 2026-12-05 · Document numbers unique per company; onboarded companies get own counters (QTN prefix), never the legacy one; NPipe numbering pinned by test · success (local) · migration 20261205140000 NOT applied
- 2026-12-05 · Company login links (/c/<slug>/login + custom domain), PDF branding reverted (NPipe formats frozen) · success (local) · tsc clean, vitest 507 pass, build ok, /login unchanged (curl) · migration 20261205130000 NOT applied; company page untested in browser (needs column); custom domain untested live
- 2026-12-05 · Phase 4 IDOR fixes across ~45 handlers (3 parallel agents) + company delete SUPER_ADMIN only · success (local) · tsc clean, vitest 461 pass, next build ok · not pushed
- 2026-12-05 · Phase 2 plans + company branding UI + first Phase 4 fixes · success (local) · tsc clean, no new lint errors, vitest 440 pass · migration written, NOT applied; nothing pushed; signed-in flows not clicked through (live DB lacks the new columns)
- 2026-12-05 · Phase 1 platform console · success · tsc (source clean), eslint clean, vitest 425 pass incl. 10 new, next build ok, curl signed-out 401/307 · signed-in pages not yet clicked through in a browser (needs operator login)
