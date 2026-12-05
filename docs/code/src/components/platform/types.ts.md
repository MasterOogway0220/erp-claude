# src/components/platform/types.ts

> TypeScript shapes of the `/api/superadmin/*` responses as the browser receives them (dates as ISO strings).

## Gotchas and constraints
Hand-maintained. `CompanyStats` duplicates the server type in `src/lib/platform/stats.ts`, because that file imports Prisma and cannot ship to the browser. Change both together.

## Related
`src/lib/platform/stats.ts`, `src/app/api/superadmin/*`.

## Login link
`CompanyDetail.company` carries `loginSlug` and `customDomain`.
