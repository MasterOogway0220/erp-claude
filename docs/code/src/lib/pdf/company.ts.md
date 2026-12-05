# src/lib/pdf/company.ts

## Why it exists
The ERP is sold to many companies. Every printed document (quotation, invoice, packing list, PO, PO acceptance letter, inspection offer, stock issue slip, client status report, dispatch dossier) and every document email must carry the letterhead of the company that issues it. Before this file each route held its own hard-coded copy of NPipe's name, address and phone as a fallback, and the dossier printed NPipe's details for everyone.

## What it does
- `loadPdfCompany(companyId, origin)`: loads the caller's company (not soft-deleted). Returns null when there is none; routes then answer 404 via `companyNotFound()`. There is no fallback company any more.
- `resolveImage(src, companyId, origin)`: turns a logo path into something react-pdf can draw.
  - Logos uploaded through the app are stored in the database and served at `/api/files/<id>`, which needs a signed-in session. react-pdf fetches images without the user's cookie, so those logos used to fail silently. They are now read straight from storage and embedded as a `data:` URI.
  - A stored file is only used when it belongs to the same company (or has no company, for files uploaded before uploads were stamped) and is an image. Another company's file id gives no logo.
  - Other site-relative paths become absolute against `origin`; full URLs pass through.
- `companyAddressLine`, `companyContactLine`, `dossierLetterhead`: the one- and three-line letterheads, skipping blank fields.
- `escapeHtml`: for company details placed into email HTML.

## Callers
The PDF and email routes listed above, plus `src/lib/po-acceptance/letter.ts` (via the `resolved` argument of `letterData`).

## Failure modes
- Logo read error: logged, document prints without the logo.
- Large logos are embedded in every PDF; uploads are already downscaled by `storeFile`.

## Tests
`src/lib/pdf/company.test.ts`.
