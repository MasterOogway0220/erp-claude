# src/app/api/quotations/[id]/pdf/route.tsx

> `/api/quotations/[id]/pdfx` — GET

See [../../README.md](../../README.md) for this module's shared behaviour, and
[the API pattern](../../../README.md) for the conventions every route follows.

## What it does

Operates on `quotation`, `companyMaster`.

- **GET** — Read

## How it works

- Gated by `checkAccess("quotation", "read")`. **Authentication only** — role enforcement is disabled app-wide.
- **Not company-scoped.** Either catalogue data (deliberately global) or scoped via a parent record — verify which before changing.
- A soft-deleted quotation (`deletedAt` set) is treated as not found.
- Offer-term values are passed through `cleanTermValue` before rendering.
  Some customers' saved terms begin with ": " and the template prints its own
  colon after the term name, so those printed "Price : : Ex-Godown" (seen on a
  live non-standard quotation, 6 Oct 2026). Only the PDF changes; the stored
  terms keep their colon.

## Gotchas

- The include must select both `preparedBy` and `dealOwner` — the non-standard
  header's "Prepared by" block prints the Inquiry Owner (`dealOwner`) with
  `preparedBy` only as fallback; drop `dealOwner` from the query and the PDF
  silently shows the wrong contact.
- The filename uses `displayInquiryNo` (digit filter) but the printed header
  shows the inquiry no. raw — the two differing is intentional.
- `params` is a `Promise` (Next.js 16) and must be awaited.
- Named `.tsx` because it contains JSX — a route file with JSX must not be `.ts`.
- Confirm the company-scoping story before reusing this as a template.
- Errors return `error.message`, so thrown text reaches the user's toast.

## Related

- `src/lib/rbac.ts`, `src/lib/prisma.ts`
- [Module overview](../../README.md)

## Security change (2026-10-22)

Lookups by id now include the caller's company (directly, or through the parent record). A record that belongs to another company returns 404 `Not found`, so existence is not leaked.

## Security change (2026-10-22, follow-up)

Letterhead (company name, address, GSTIN) is read for the caller's company (`findUnique` by `companyId`), not the first company in the table. No company means the default letterhead.

## Company letterhead
The issuing company's name, address, contact details and logo come from `loadPdfCompany` (`src/lib/pdf/company.ts`). There is no hard-coded NPipe fallback: a caller with no company gets 404. Uploaded logos are embedded from storage, so they print even though `/api/files` needs a session.
