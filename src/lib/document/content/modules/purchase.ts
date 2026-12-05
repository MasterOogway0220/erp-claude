import type { ModuleDoc } from "../types";

export const doc: ModuleDoc = {
  slug: "purchase",
  title: "Purchase",
  group: "Buying and stock",
  summary:
    "Buying material from vendors: from an internal request, through asking vendors for prices and comparing them, to a purchase order and following it up until the goods arrive.",
  purpose: [
    "A piping trader rarely holds every size and grade a client orders. Whatever is not in stock has to be bought, and buying well means asking several vendors, comparing their offers fairly and keeping a record of why one was chosen.",
    "The Purchase module carries that chain. A {{PR|purchase requisition}} says what is needed. An {{RFQ}} asks vendors to quote. Their replies are lined up on a {{CS|comparative statement}} that ranks them {{L1}}, L2, L3. The winner gets a {{PO|purchase order}}, and the buyer then tracks the vendor until the material is received into stock on a {{GRN}}.",
    "Every step leaves a document with its own number, so an auditor can walk from a purchase order back to the request that caused it and the price comparison that justified it.",
  ],
  whoUsesIt:
    "The purchase team (buyers and the purchase head). Sales staff see requisitions that were raised automatically from their orders. Stores and quality pick up the trail once goods arrive.",
  screens: [
    { name: "Purchase Dashboard", path: "/purchase/dashboard", what: "Headline numbers for open requisitions, RFQs and purchase orders." },
    { name: "Purchase Requisitions", path: "/purchase", what: "The register of internal requests to buy, with their approval status. New ones are created at `/purchase/requisitions/create`." },
    { name: "RFQ Management", path: "/purchase/rfq", what: "Requests for quotation sent to several vendors, and the screen where each vendor's reply is keyed in." },
    { name: "Supplier Quotations", path: "/purchase/supplier-quotations", what: "A register of offers received from vendors, with extra charges and attached documents (for example the vendor's own PDF quote)." },
    { name: "Comparative Statements", path: "/purchase/comparative-statement", what: "Side-by-side ranking of vendor offers for one RFQ, cheapest total landed cost first, and the place where a vendor is selected." },
    { name: "Purchase Orders", path: "/purchase/orders/create", what: "Create a purchase order, view its detail page, print or download it as a PDF, amend it and record vendor progress." },
    { name: "Vendor Tracking", path: "/purchase/follow-up", what: "Open purchase orders and how far each vendor has got, for chasing deliveries." },
  ],
  flow: [
    {
      title: "Someone needs material",
      plain:
        "A purchase requisition is raised. It can be against a client order (the commonest case), to top up stock, or an emergency. When a {{SO|sales order}} cannot be fully covered from stock, the system can raise the requisition for the shortfall automatically.",
      technical:
        "Types are `AGAINST_SO`, `STOCK_REPLENISHMENT`, `EMERGENCY`. Only the first is automated, through `POST /api/sales-orders/[id]/generate-pr`, which calls `src/lib/business-logic/auto-pr-generation.ts`. Each automatic line carries the order's technical requirements as text so the buyer knows what the material must pass, not only what it is.",
    },
    {
      title: "The requisition is approved",
      plain:
        "A requisition moves from draft to pending approval, then approved or rejected. Once a purchase order is raised from it, it is marked as converted so it is not bought twice.",
      technical: "PRStatus: `DRAFT -> PENDING_APPROVAL -> APPROVED | REJECTED -> PO_CREATED`, enforced by a transition map in `src/app/api/purchase/requisitions/[id]/route.ts`.",
    },
    {
      title: "Vendors are asked to quote",
      plain:
        "An RFQ is created from the requisition and addressed to several vendors, each with a deadline. Two days before the deadline the system can remind vendors who have not replied, and marks those who never respond.",
      technical:
        "`RFQ` with one `RFQVendor` row per vendor. Reminders come from the daily {{cron}} job `/api/cron/rfq-reminders` with logic in `src/lib/purchase/rfq-reminders.ts` (2 days lead, 20 hour cooldown). Needs `CRON_SECRET` and working SMTP to actually send.",
    },
    {
      title: "Vendor replies are recorded",
      plain:
        "Each vendor's offer is keyed in: material price, freight, testing, inspection, packing, tax, delivery time and the price basis (for example ex-works or delivered).",
      technical: "Stored as `VendorQuotation` against the `RFQVendor`, via `POST /api/purchase/rfq/[id]/quotations`. The separate Supplier Quotations register (`SupplierQuotation` with charges and documents) holds offers with their attachments.",
    },
    {
      title: "Offers are compared fairly",
      plain:
        "The comparative statement ranks vendors by total landed cost, meaning everything it costs to get the material to us, not just the headline rate. The cheapest is L1, the next L2, and so on.",
      technical:
        "`POST /api/purchase/comparative-statement` builds one `CSEntry` per vendor quotation, sums material, freight, testing, {{TPI}} and packing plus GST, sorts ascending and assigns `rank` L1..Ln.",
    },
    {
      title: "A vendor is chosen, with reasons",
      plain:
        "The buyer selects a vendor. Choosing anyone other than L1 requires a written justification, which stays on record.",
      technical: "Enforced in `PATCH /api/purchase/comparative-statement/[id]`: a non-rank-1 selection without `justificationRemarks` returns 400.",
    },
    {
      title: "The purchase order is issued",
      plain:
        "A purchase order is raised to the chosen vendor, numbered, and can be printed or downloaded as a {{PDF}} to send. If terms change later, an amendment creates a new revision of the order rather than overwriting the original.",
      technical:
        "`POST /api/purchase/orders`. Amendment (`POST /api/purchase/orders/[id]/amend`) creates a new `PurchaseOrder` numbered `<poNo>-R<n>` with `version + 1` in DRAFT and writes an audit row.",
    },
    {
      title: "The vendor is followed up",
      plain:
        "The buyer records the vendor's progress: acknowledged the order, in production, ready for dispatch. These steps can be skipped (a vendor shipping from stock is never in production) but never go backwards.",
      technical: "Milestones `ACKNOWLEDGED`, `IN_PRODUCTION`, `READY_FOR_DISPATCH` sit between `SENT_TO_VENDOR` and receipt; ordering lives in `src/lib/purchase/po-milestones.ts`.",
    },
    {
      title: "Goods arrive",
      plain:
        "When material is received the stores team records a {{GRN|goods receipt note}} in the Inventory module. That receipt, not a button, is what marks the purchase order partly or fully received.",
      technical: "The GRN route sets `PARTIALLY_RECEIVED` / `FULLY_RECEIVED` directly, on purpose, so a vendor who skipped milestones cannot block receipt.",
    },
  ],
  data: [
    { model: "PurchaseRequisition", plain: "The internal request to buy, with type, reason, linked sales order and lines (`PRItem`)." },
    { model: "RFQ", plain: "The request for quotation, with the vendors it went to (`RFQVendor`) and their reminder history." },
    { model: "VendorQuotation", plain: "One vendor's reply to an RFQ, with its cost breakdown and price basis." },
    { model: "SupplierQuotation", plain: "A vendor offer in the Supplier Quotations register, with extra charges and attached files." },
    { model: "ComparativeStatement", plain: "The ranking of offers for one RFQ (`CSEntry` per vendor), the selected vendor and any justification." },
    { model: "PurchaseOrder", plain: "The order sent to the vendor, its lines (`POItem`), status, version number for amendments and delivery details." },
  ],
  rules: [
    {
      plain: "Vendors are ranked on total landed cost, not on rate, because one vendor's price may include freight and insurance while another's does not.",
      technical: "Price basis values: `EX_WORKS`, `FOR`, `CIF`, `FOB`, `DELIVERED`. See `src/lib/constants/supplier-quotations.ts`.",
    },
    { plain: "Picking any vendor other than the cheapest (L1) needs a written reason." },
    {
      plain: "A purchase order follows a fixed sequence of statuses and invalid jumps are refused.",
      technical: "`DRAFT -> PENDING_APPROVAL -> OPEN -> SENT_TO_VENDOR -> ACKNOWLEDGED -> IN_PRODUCTION -> READY_FOR_DISPATCH -> PARTIALLY_RECEIVED -> FULLY_RECEIVED -> CLOSED`, plus `CANCELLED`. Validated in `src/app/api/purchase/orders/[id]/route.ts`.",
    },
    { plain: "Delivery status comes from what was actually counted in on a GRN, never from someone clicking received." },
    {
      plain: "Amending a purchase order keeps the old one and creates a numbered revision, so the history is preserved.",
    },
    {
      plain: "Every document gets a number from the shared numbering service, per company and per {{FY|financial year}}.",
      technical: "`generateDocumentNumber()` in `src/lib/document-numbering.ts`.",
    },
  ],
  connections: [
    { slug: "orders", how: "A sales order that cannot be covered from stock raises a requisition for the shortfall." },
    { slug: "inventory", how: "Receipts against a purchase order are recorded as GRNs, which create stock lines under inspection." },
    { slug: "quality", how: "Received material is inspected before it can be used. Inspection results feed the vendor performance report." },
    { slug: "masters", how: "Vendors, products, sizes and terms come from the master lists." },
    { slug: "pdfs", how: "The purchase order prints and downloads as a PDF." },
  ],
  gaps: [
    "Approval by order value (purchase head, director, management thresholds) is described in the original workflow but not built. A config type exists and nothing calls it, so any approver can approve any value.",
    "Role enforcement is switched off across the ERP by owner decision, so in practice any logged-in user of the company can approve a requisition or comparative statement.",
    "Stock replenishment requisitions are manual: no minimum stock level is stored anywhere, so the system cannot suggest them.",
    "The variance check compares a purchase order with the sales quotation behind its sales order line by line position, so reordering lines produces false differences.",
    "RFQ reminder emails need SMTP settings and a cron secret; without them reminders are recorded but not sent.",
  ],
  technical: [
    {
      heading: "Routes and pattern",
      body: [
        "All routes live under `src/app/api/purchase/` and follow the standard pattern: `checkAccess(resource, action)` for authentication, `companyFilter(companyId)` to scope rows to the active company, a document number from `generateDocumentNumber()`, and a non-blocking audit row.",
        "RFQ and comparative statement routes are gated on the `purchaseOrder` resource rather than their own.",
        "List endpoints accept `pageSize` (default and cap 500) and `?view=list` for a lighter summary shape.",
      ],
      files: [
        "src/app/api/purchase/requisitions/route.ts",
        "src/app/api/purchase/rfq/route.ts",
        "src/app/api/purchase/comparative-statement/[id]/route.ts",
        "src/app/api/purchase/orders/[id]/route.ts",
        "src/app/api/purchase/orders/[id]/amend/route.ts",
        "src/app/api/purchase/orders/[id]/pdf/route.tsx",
      ],
    },
    {
      heading: "Business logic helpers",
      body: [
        "`auto-pr-generation.ts` turns a reservation shortfall into an `AGAINST_SO` requisition and suppresses trivial shortfalls below a minimum quantity.",
        "`technical-requirements.ts` renders the order-processing configuration of a sales-order line as text for the PR line.",
        "`po-variance-detection.ts` reports rate, quantity and total differences between a PO and its quotation and flags large ones.",
        "`po-milestones.ts` and `rfq-reminders.ts` are pure functions with unit tests against a fixed clock.",
      ],
      files: [
        "src/lib/business-logic/auto-pr-generation.ts",
        "src/lib/business-logic/technical-requirements.ts",
        "src/lib/business-logic/po-variance-detection.ts",
        "src/lib/purchase/po-milestones.ts",
        "src/lib/purchase/rfq-reminders.ts",
        "src/app/api/cron/rfq-reminders/route.ts",
      ],
    },
  ],
};
