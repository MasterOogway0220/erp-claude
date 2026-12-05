# PROGRESS

State that outlives the session. Newest entry on top. Keep the top 40 lines current (printed at session start).

## Now
- Goal: turn the ERP into a sellable SaaS; build the platform console at /superadmin (spec: docs/specs/platform-admin.md)
- Branch: master (solo dev, direct commits)
- Done-condition: phase acceptance in the spec
- Next step: Phase 2 schema (company status, enabled modules, user cap, brand colour). Needs approval and a hand-applied migration (no shadow DB on Hostinger)
- Blocked on: approval of the Phase 2 schema change

## Log
- 2026-12-05 · Phase 1 platform console · success · tsc (source clean), eslint clean, vitest 425 pass incl. 10 new, next build ok, curl signed-out 401/307 · signed-in pages not yet clicked through in a browser (needs operator login)
