# src/app/api/masters/catalog-import/[kind]/route.ts

## Why it exists
Excel upload into a company's own catalog. `kind` is one of products, sizes, lengths, dimensional-standards, additional-specs, units, tax.

- `GET`: downloads the template (any user with masters read).
- `POST` (multipart `file`, masters write): parses with `parseCatalogWorkbook`, skips rows already in the company's list, saves the rest in one transaction stamped with the company's id, audits the import, and clears the units/tax cache. Answers `{ created, skipped }`, or 400 with `problems`.

## Who may upload
Only companies with their own catalog (403 otherwise). The shared catalog (NPipe) is maintained by its seed scripts and is never changed from here.

## Tests
`src/lib/masters/catalog-import-route.test.ts`.
