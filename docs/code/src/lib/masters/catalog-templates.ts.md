# src/lib/masters/catalog-templates.ts

## Why it exists
The fixed Excel template for each catalog master: column headers in order, which are required, what type each must be (text, number, percent, date, or one of a fixed list such as pipe type `CS_AS` / `SS_DS`), and an example value. Kept free of the spreadsheet library so master pages can import the labels without shipping `xlsx` to the browser. Parsing lives in `catalog-import.ts`.
