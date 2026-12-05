# src/app/api/quotations/[id]/email/route.tsx

> `/api/quotations/[id]/emailx` — POST

See [../../README.md](../../README.md) for this module's shared behaviour, and
[the API pattern](../../../README.md) for the conventions every route follows.

## What it does

Operates on `quotation`, `companyMaster`, `quotationEmailLog`.

- **POST** — Create

## How it works

- Gated by `checkAccess("quotation", "write")`. **Authentication only** — role enforcement is disabled app-wide.
- **Not company-scoped.** Either catalogue data (deliberately global) or scoped via a parent record — verify which before changing.
- Writes an audit row. Audit failures are swallowed and never block the operation.
- Sends mail through `mailer()`. **SMTP is not configured in production**, so this currently fails with a message naming the missing variables.
- A soft-deleted quotation (`deletedAt` set) is treated as not found.
- Offer-term values go through `cleanTermValue` before the HTML is built, as in
  the PDF route: some customers' saved terms begin with ": ", and the
  templates print their own colon, so the emailed copy read "Price : :
  Ex-Godown" (6 Oct 2026). Stored terms are not changed.

## Gotchas

- The include must select both `preparedBy` and `dealOwner` — both HTML
  templates print the Inquiry Owner (`dealOwner`) as our contact, with
  `preparedBy` only as fallback. Since 2026-09-19 the email signature follows
  the same rule (it used to sign as the sender, so an admin emailing on a
  salesperson's behalf signed the mail while the attachment named the
  salesperson — the client asked for one name on both).
- `params` is a `Promise` (Next.js 16) and must be awaited.
- Named `.tsx` because it contains JSX — a route file with JSX must not be `.ts`.
- Confirm the company-scoping story before reusing this as a template.
- Errors return `error.message`, so thrown text reaches the user's toast.

## Company isolation

The auto-supersede on sending a revision (`updateMany` by `quotationNo`) is
limited to the caller's company, so another company's quotation with the same
number is never marked SUPERSEDED.

## Related

- `src/lib/rbac.ts`, `src/lib/prisma.ts`
- `src/lib/mailer.ts`
- [Module overview](../../README.md)

## Security change (2026-10-22)

Refuses a second successful send to the same address and subject within 60s (409). Failed sends are not counted. Not atomic: two requests in the same instant can both pass.

## Security change (2026-10-22, follow-up)

Letterhead (company name, address, GSTIN) is read for the caller's company (`findUnique` by `companyId`), not the first company in the table. No company means the default letterhead.

## Company letterhead
The issuing company's name, address, contact details and logo come from `loadPdfCompany` (`src/lib/pdf/company.ts`). There is no hard-coded NPipe fallback: a caller with no company gets 404. Uploaded logos are embedded from storage, so they print even though `/api/files` needs a session.
