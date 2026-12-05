# src/components/masters/catalog-import.tsx

## Why it exists
The "Import from Excel" button and dialog on the catalog master pages: pick the list (where a page covers more than one), download its template, upload the filled file, see every problem row if it is refused.

## Where it shows
The products (per tab), sizes, lengths, units and tax pages render it only when `useActiveCompany().company?.ownCatalog` is true. For NPipe the pages render exactly as before: the header gets no extra element, not even an empty container.
