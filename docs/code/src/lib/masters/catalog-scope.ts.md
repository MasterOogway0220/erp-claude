# src/lib/masters/catalog-scope.ts

## Why it exists
The catalog masters (products, sizes, lengths, dimensional standards, additional specs, units, tax rates) used to be one list shared by every company: reads were deliberately unscoped so NPipe's test company sees NPipe's steel catalog. Companies onboarded from the console must instead keep their own catalog, and must not see or change anyone else's. This file is the single rule every catalog route uses.

## The two kinds of company
- **Shared catalog** (`CompanyMaster.ownCatalog = false`): every company that existed before the platform, NPipe included. They see every catalog row except rows that belong to a company with its own catalog. While no such company exists that is every row, so their queries are literally the old ones (`where` is `{}`; pinned by tests).
- **Own catalog** (`ownCatalog = true`, set at onboarding): sees and changes only rows with its own `companyId`.

## Exports
- `catalogScope(companyId)`: loads the flag (and, for the shared catalog, the list of own-catalog companies to exclude).
- `inCatalog(scope, filters)`: list `where`.
- `catalogRow(scope, id)`: one row by id, only if visible. Used before every read, update and delete by id, so a company cannot reach another catalog's row (404).
- `usageScope(scope, relation)`: "is this still used?" counts, narrowed to the company's own documents for own-catalog companies; unchanged for the shared catalog.
- `scope.cacheKey`: master-cache key; the shared catalog keeps its single shared entry.

## Duplicates
Uniqueness that used to be a global database index (length label, standard code, unit code, product+spec name) is now per company in the database. The routes check for a duplicate within the visible catalog before saving, so the shared catalog refuses the same duplicates it always did.

## Tests
`catalog-scope.test.ts`, `catalog-routes.test.ts`.
