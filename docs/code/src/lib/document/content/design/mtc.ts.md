# src/lib/document/content/design/mtc.ts

> Diagrams and dated change history for the Mill Test Certificates (MTC) module page (`/document/modules/mtc`).

## Why this exists
The module page opens with a high-level diagram, a low-level diagram and a timeline of how the module was built, so a developer can explain the module and its history to a client without reading code. See [the docs site README](../../README.md). The written explanation of the module itself is in [`content/modules/mtc.ts`](../modules/mtc.ts.md).

## What it does
Exports `design: ModuleDesign`:
- `hld`: 10 boxes (Quality team, Mills and vendors, MTC repository, Certificate screens, Material spec master, MTC module, Certificate records, Inventory, Certificate PDF, Dispatch dossier).
- `lld`: 10 boxes naming real routes, code and tables.
- `themes`: 9 named changes, oldest first; the first is the module's first build: "Certificate numbers on received material", "Issuing the company's own certificates", "Certificate matches the company's sample", "Certificates attached to heats", "Soft delete tried and rolled back", "PDF download and logo", "Faster screens", "Security review fixes", "Documentation".

## How it works
Plain data. Each theme lists 10-character commit hash prefixes from `data/history.json`; `module-timeline.ts` turns them into dated branches. Commits made after this file was written appear on the page as "Other changes, <month>" until someone adds them to a theme here.

## Gotchas and constraints
- The low-level boxes name real files and functions; when one of these is renamed or removed, update this file in the same commit. Files referenced: `src/app/(dashboard)/quality/mtc/page.tsx`, `src/app/(dashboard)/quality/mtc/certificates`, `src/app/(dashboard)/quality/mtc/material-specs`, `src/app/api/quality/mtc/route.ts`, `src/app/api/quality/mtc/[id]/route.ts`, `src/app/api/mtc/certificates/route.ts`, `src/app/api/mtc/certificates/[id]/route.ts`, `src/lib/document-numbering.ts`, `src/app/api/mtc/certificates/[id]/generate-results/route.ts`, `src/app/api/mtc/material-specs/route.ts`, `src/app/api/mtc/material-specs/[id]/route.ts`, `src/app/api/mtc/notes/route.ts`, `src/app/api/mtc/certificates/[id]/pdf/route.tsx`, `src/lib/pdf/mtc-certificate-pdf.tsx`.
- `design.test.ts` checks the grid, the edges and every commit prefix (it must exist and be tagged with this module).

## Related
`content/design/index.ts`, `content/types.ts`, `content/modules/mtc.ts`, `app/document/modules/[slug]/page.tsx`.
