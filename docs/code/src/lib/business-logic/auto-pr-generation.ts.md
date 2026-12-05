# src/lib/business-logic/auto-pr-generation.ts

> Raises a Purchase Requisition automatically when a sales order cannot be
> fully served from stock.

## Why this exists

When a sales order is confirmed, stock is reserved against it. Whatever cannot
be reserved has to be bought, and someone has to notice the shortfall and raise
a PR. Doing that by eye across a multi-line order is where orders slip.

This closes the loop: the shortfall computed during reservation becomes a
requisition automatically.

## What it does

Builds a set of `ShortfallItem`s — product, material, size, required quantity,
available quantity, shortfall — and creates a `PurchaseRequisition` of type
`AGAINST_SO` with a line per shortfall, writing an audit entry.

Each PR line also carries `technicalRequirements` — the order-processing
configuration for that sales-order line, rendered as text by
`src/lib/business-logic/technical-requirements.ts`. Without it a PR told the
purchase in-charge only what the material *is*, never what it has to *pass*, so
an enquiry could go out for material that cannot meet the client's inspection,
testing, coating or marking requirements; the non-compliance surfaced at GRN.

Also exports configuration around when a shortfall is worth acting on
(`minShortfallQty`).

## How it works

`analyzeSalesOrderShortfall` computes the shortfall per SO line: the company's
ACCEPTED stock matching product/material/size, against the line quantity less
what is already reserved.

A minimum-quantity threshold suppresses trivial shortfalls; raising a
requisition for a metre of pipe creates more administration than it saves.
The skip reason is reported rather than silently dropped.

The generated PR is linked to the sales order, so the PR → RFQ → CS → PO chain
carries the reference through to the purchase order and the eventual GRN. That
link is what makes end-to-end traceability work: a client asking why their
order is late can be answered from the PO's delivery status.

## Domain notes

**This is the sales-order route into procurement, and it is the only automatic
one.** The purchase workflow document also specifies **stock replenishment**
PRs driven by a minimum stock level per item — "Current Stock | Min Level |
Reorder Qty". That is **not implemented**: no minimum level is stored anywhere,
so the `STOCK_REPLENISHMENT` requisition type exists but is only usable
manually. Do not assume min-level reordering works.

**PR types:** `AGAINST_SO` (this file), `STOCK_REPLENISHMENT` (manual),
`EMERGENCY`.

## Gotchas and constraints

- **Triggered from a route, not a schedule.** `/api/sales-orders/[id]/generate-pr`
  calls it; nothing runs it in the background.
- **No deduplication against existing PRs.** Calling twice for the same
  shortfall creates two requisitions.
- Matching is on product/material/size strings, which must line up with how the
  quotation captured them.
- The created PR is `DRAFT` — it still needs a buyer to act on it.

## Company isolation

`analyzeSalesOrderShortfall(salesOrderId, companyId)`,
`autoGeneratePRFromShortfall(salesOrderId, companyId, requestedById, ...)` and
`handleAutoGeneratePR(salesOrderId, companyId, userId, options)` all take the
caller's company:

- the SO is loaded with `ownedWhere`, so another company's SO throws
  "Sales Order not found";
- available stock is summed over the company's own `InventoryStock` only
  (it used to span every company, hiding real shortfalls);
- the PR is created with `companyId` and its number comes from
  `generateDocumentNumber("PURCHASE_REQUISITION", companyId, tx)`, the same
  per-company series the allotment route uses. It used to have no company and
  a hand-rolled counter on the null-company sequence, which also never reset
  at the financial-year change.

Only caller: `src/app/api/sales-orders/[id]/generate-pr/route.ts`.

## Related

- `src/app/api/sales-orders/[id]/generate-pr/route.ts` — the caller.
- `src/app/api/sales-orders/[id]/allotment/route.ts` — reservation, where the
  shortfall is computed.
- `src/lib/business-logic/technical-requirements.ts` — what goes into
  `PRItem.technicalRequirements`.
- `prisma/schema.prisma` → `PurchaseRequisition`, `RequisitionType`.
- `src/lib/purchase/rfq-reminders.ts` — the next step in the chain.
