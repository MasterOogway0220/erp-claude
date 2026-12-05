# src/components/platform/stat-tile.tsx

> One labelled number, with an optional hint line and a skeleton while loading.

## Why this exists
Overview and company pages show the same KPI shape; one component keeps them consistent.

## What it does
Props: `label`, `value`, `hint?`, `loading?`. Bordered, no shadow (frontend rule 18).

## Related
`src/app/(platform)/superadmin/page.tsx`, `companies/[id]/page.tsx`.
