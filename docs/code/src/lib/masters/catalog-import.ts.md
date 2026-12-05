# src/lib/masters/catalog-import.ts

## Why it exists
Companies with their own catalog fill it by uploading Excel in a fixed format. This file builds the template and reads uploads. Pure: no database.

## Rules
- `templateWorkbook(kind)`: the data sheet holds only the header row. Examples and instructions sit on a separate "Instructions" sheet, so an example can never be imported, and a real row is never mistaken for one.
- `parseCatalogWorkbook(kind, buffer)`: the first row must match the template exactly (case and spacing ignored), or the file is refused as a whole. Every data row is validated; any invalid row refuses the whole file, listing up to 200 problems with spreadsheet row numbers. Blank rows are ignored. Limits: 5 MB, 5000 rows.
- `IDENTITY` / `identityKey`: which fields make two rows the same record (e.g. a unit's code, a size's label and pipe type), case and padding ignored. The route uses it to skip rows already in the list and repeats within the file.

## Tests
`catalog-import.test.ts`.
