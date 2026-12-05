# src/lib/platform/delete-company-route.test.ts

> Tests for `DELETE /api/superadmin/companies/[id]`.

## What it covers
Only a super admin may delete; the typed name must match; an unknown or
already-deleted company gives 404; a successful delete sets `deletedAt` and
SUSPENDED status and writes an audit row. Prisma and the session are mocked.

## Related
`src/app/api/superadmin/companies/[id]/route.ts`, `src/components/platform/delete-company.tsx`.
