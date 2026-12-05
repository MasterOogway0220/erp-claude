# src/app/api/quotations/route.ts

> `/api/quotations` — GET, POST

See [README.md](README.md) for this module's shared behaviour, and
[the API pattern](../README.md) for the conventions every route follows.

## What it does

Operates on `quotation`, `tender`, `customerMaster`, `customerContact`, `buyerMaster`, `user`.

- **GET** — Read
- **POST** — Create

## How it works

- Gated by `checkAccess("quotation", "read")`, `checkAccess("quotation", "write")`. **Authentication only** — role enforcement is disabled app-wide.
- Company-scoped with `companyFilter(companyId)`.
- Allocates a document number with `generateDocumentNumber()` (per company, per financial year).
- `?search=` uses `quotationSearchWhere` / `tenderSearchWhere` from
  `src/lib/quotations/listing.ts`: our number, customer, the client's enquiry
  no. / reference, and the source tender's number or the client's tender ref.
- The list excludes soft-deleted quotations and soft-deleted tenders (`deletedAt: null`).
- Writes an audit row. Audit failures are swallowed and never block the operation.

### Item rates on create

Quantity is required and must be positive. The unit rate is not: a draft can be
saved with lines still to be priced, and the gate that insists on prices lives
on the status change to `PENDING_APPROVAL`, not here.

What the route does enforce is the *shape* of a rate. Each item goes through
`normalizeItemPricing` from `src/lib/quotations/pricing.ts` — shared with the
PUT route and tested there, rather than duplicated in both handlers:

- blank / absent → stored as `NULL`, meaning "not priced yet" — **not** `0`
- `0` → stored as `0`, a real quoted price (free, or included in another line)
- negative or unparseable → rejected with the offending item number
- `isRegret` set → rate forced to `NULL` and amount to `0`, whatever the client
  sent, because a line we decline to quote has no price by definition

Amounts are recomputed as qty × rate when the client's `amount` is missing or
invalid, so a priced line cannot slip through totalling zero. The quotation
subtotal is summed from the normalised amounts *after* this loop runs, which is
what keeps regretted lines out of the total.

### Remarks

`remarks` is the quotation-level "Remarks:" line printed between the Total row
and OFFER TERMS. It is trimmed and stored as `null` when blank, so an untouched
textarea never persists `""`. Per-item `remark` is a different column (the
"Remark/Material Code" cell).

### Line mapping

POST stores the lines through `quotationItemRows` in
[`src/lib/quotations/item-rows.ts`](../../../lib/quotations/item-rows.ts.md),
the same mapping a tender's order quotation uses when its lines are typed on
the client PO screen.

### Customer item IDs

After a **non-standard** quotation is created, `rememberClientItems`
(`src/lib/quotations/client-items.ts`) upserts each line's `materialCodeLabel`
into `ClientItemMaster` for that customer, so the IDs are suggested next time.
It runs after the save, outside the transaction, and cannot fail the request.

## Gotchas

- Errors return `error.message`, so thrown text reaches the user's toast.
- Sending `unitRate: 0` and omitting `unitRate` are different requests now.
  Anything that rebuilds an item payload must preserve the distinction.

## Company isolation

POST verifies with `firstForeignRef` that `buyerId` (when not a `cc_`
contact), `paymentTermsId`, `deliveryTermsId`, `dealOwnerId` (a `User` of the
company) and `sourceTenderId` are the caller's company's (404 naming the field
otherwise). A `cc_<contactId>` buyer must be a contact of one of the company's
customers, so a BuyerMaster is never minted under another company's customer.
The customer itself was already checked with `companyFilter`.

## Related

- `src/lib/rbac.ts`, `src/lib/prisma.ts`
- `src/lib/document-numbering.ts`
- [Module overview](README.md)

## Change (2026-11-18, row cap)

The list GET takes `pageSize` (default and cap 500) via `takeFrom` in `src/lib/pagination.ts`, applied to the quotation revisions before they are collapsed to one row per quotation, and to the tender rows. Callers that pass no pageSize get the newest 500 of each. There is no offset yet, so a screen that filters in the browser cannot reach rows past the newest 500; server-side paging is the upgrade when a table nears that size.
