# src/app/api/reports/client-status/[salesOrderId]/email/route.tsx

> `/api/reports/client-status/[salesOrderId]/emailx` — POST

See [../../../README.md](../../../README.md) for this module's shared behaviour, and
[the API pattern](../../../../README.md) for the conventions every route follows.

## What it does

Operates on `companyMaster`.

- **POST** — Create

## How it works

- Gated by `checkAccess("salesOrder", "read")`. **Authentication only** — role enforcement is disabled app-wide.
- **Not company-scoped.** Either catalogue data (deliberately global) or scoped via a parent record — verify which before changing.
- Writes an audit row. Audit failures are swallowed and never block the operation.
- Sends mail through `mailer()`. **SMTP is not configured in production**, so this currently fails with a message naming the missing variables.
- Renders the PDF in-process with `@react-pdf/renderer`. There is no browser
  binary involved: Puppeteer and `@sparticuz/chromium` were removed once the
  last route was migrated, which took roughly 50MB out of the lambda bundle
  and removed the cold-start failures the Chromium launch used to cause.
  `maxDuration` and `memory` are still raised in `vercel.json` for the
  heaviest documents.

## Gotchas

- `params` is a `Promise` (Next.js 16) and must be awaited.
- Named `.tsx` because it contains JSX — a route file with JSX must not be `.ts`.
- Confirm the company-scoping story before reusing this as a template.
- Errors return `error.message`, so thrown text reaches the user's toast.

## Company isolation

Because this handler sends mail, it checks the SO is the caller's company's
itself (`count` with `ownedWhere`, 404) before fetching the report, rather than
relying only on the data route. The fetched id is `encodeURIComponent`-ed.
Nothing is emailed or audited for a foreign id.

## Related

- `src/lib/rbac.ts`, `src/lib/prisma.ts`
- `src/lib/mailer.ts`
- `src/lib/pdf/render-pdf.ts`
- [Module overview](../../../README.md)

## Security change (2026-10-22, follow-up)

Letterhead (company name, address, GSTIN) is read for the caller's company (`findUnique` by `companyId`), not the first company in the table. No company means the default letterhead.

## Company letterhead
The issuing company's name, address, contact details and logo come from `loadPdfCompany` (`src/lib/pdf/company.ts`). There is no hard-coded NPipe fallback: a caller with no company gets 404. Uploaded logos are embedded from storage, so they print even though `/api/files` needs a session.
