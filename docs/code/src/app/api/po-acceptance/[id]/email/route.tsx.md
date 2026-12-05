# src/app/api/po-acceptance/[id]/email/route.tsx

> `/api/po-acceptance/[id]/emailx` — POST

See [../../README.md](../../README.md) for this module's shared behaviour, and
[the API pattern](../../../README.md) for the conventions every route follows.

## What it does

Operates on `pOAcceptance`, `pOAcceptanceEmailLog`.

- **POST** — Create

## How it works

- Gated by `checkAccess("poAcceptance", "write")`. **Authentication only** — role enforcement is disabled app-wide.
- **Not company-scoped.** Either catalogue data (deliberately global) or scoped via a parent record — verify which before changing.
- Writes an audit row. Audit failures are swallowed and never block the operation.
- Sends mail through `mailer()`. **SMTP is not configured in production**, so this currently fails with a message naming the missing variables.
- The letter embedded in the mail body is the HTML template
  (`po-acceptance-template.ts`), fed by `LETTER_INCLUDE` + `letterData` from
  `src/lib/po-acceptance/letter.ts` — the same pair the PDF download uses, so
  the emailed and downloaded letters carry the same fields (logo, the client's
  PO line refs, our follow-up person). `letterData` makes the logo URL
  absolute: a relative `src` is a broken image in a mail client.

## Gotchas

- `params` is a `Promise` (Next.js 16) and must be awaited.
- Named `.tsx` because it contains JSX — a route file with JSX must not be `.ts`.
- Confirm the company-scoping story before reusing this as a template.
- Errors return `error.message`, so thrown text reaches the user's toast.

## Related

- `src/lib/rbac.ts`, `src/lib/prisma.ts`
- `src/lib/mailer.ts`
- `src/lib/po-acceptance/letter.ts`, `src/lib/pdf/po-acceptance-template.ts`
- [Module overview](../../README.md)

## Security change (2026-10-22)

Refuses a second successful send to the same address and subject within 60s (409). Failed sends are not counted. Not atomic: two requests in the same instant can both pass.

## Company letterhead
The issuing company's name, address, contact details and logo come from `loadPdfCompany` (`src/lib/pdf/company.ts`). There is no hard-coded NPipe fallback: a caller with no company gets 404. Uploaded logos are embedded from storage, so they print even though `/api/files` needs a session.
