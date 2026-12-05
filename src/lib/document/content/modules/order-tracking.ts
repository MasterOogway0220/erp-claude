import type { ModuleDoc } from "../types";

export const doc: ModuleDoc = {
  slug: "order-tracking",
  title: "Order Tracking",
  group: "Selling",
  summary:
    "A live progress view for each order: seven stages from PO received to dispatch, with a completion percentage.",
  purpose: [
    "Clients and managers ask the same question many times a day: where is my order? Order Tracking answers it without anyone having to chase the warehouse, purchase or quality teams.",
    "Each order is shown as seven stages: PO Received, PO Acceptance, Material Preparation, Inspection, Lab Testing, Documentation and Dispatch Clearance. Each stage is Completed, In progress or Pending, and the order gets an overall percentage.",
    "Nobody fills the tracker in by hand. Every stage is worked out from the real documents already in the system: the acceptance, purchase orders and goods receipts, inspections, lab reports, mill certificates ({{MTC|MTCs}}), packing lists and dispatch notes.",
  ],
  whoUsesIt: "Sales coordinators and management, typically when a client asks for a status update.",
  screens: [
    { name: "Order Tracking list", path: "/po-tracking", what: "Every non-cancelled order with its stage summary and completion percentage, searchable and filterable by status." },
    { name: "Order tracking detail", path: "/po-tracking/[id]", what: "The seven stages for one order, each with its explanation and links to the underlying documents." },
  ],
  flow: [
    {
      title: "PO Received",
      plain: "Always complete once an order exists. Shows the order number, the client's PO number and the client.",
    },
    {
      title: "PO Acceptance",
      plain: "Complete when the client's PO has been accepted, in progress while under review, pending if not yet done or rejected.",
    },
    {
      title: "Material Preparation",
      plain: "Follows the purchase orders raised for this order: complete when every one has been fully received into stock, in progress while some are still open.",
      technical: "Reads `PurchaseOrder.status` (FULLY_RECEIVED or CLOSED) and counts {{GRN|GRNs}}. Stock served from the warehouse without a purchase order does not move this stage, so an order supplied entirely from stock can show it as pending.",
    },
    {
      title: "Inspection",
      plain: "Complete when every recorded inspection on the order's stock has passed, in progress when some passed and some failed, pending while stock awaits inspection.",
    },
    {
      title: "Lab Testing",
      plain: "Complete when all lab reports are done, in progress while lab letters are out and reports awaited. If inspection is done and there is no lab work, it is treated as not required.",
      technical: "That last case is an inference, not a recorded fact; the source comments mark it.",
    },
    {
      title: "Documentation",
      plain: "Complete when every mill test certificate on the order is verified, in progress when some are or when inspection is done and documents are being prepared.",
      technical: "Reads `MTCDocument.verificationStatus` on certificates attached to the order's purchase orders, so certificates for stock served from the warehouse are not counted here.",
    },
    {
      title: "Dispatch Clearance",
      plain: "Complete once a dispatch note exists, in progress when only a {{packing-list|packing list}} has been made.",
    },
    {
      title: "Completion percentage",
      plain: "Each completed stage counts as one, each stage in progress as half. The total is shown as a percentage of the seven stages.",
      technical: "`computeCompletion` in the tracking routes.",
    },
  ],
  data: [
    { model: "SalesOrder", plain: "The order being tracked, with its client and client PO." },
    { model: "POAcceptance", plain: "Read for the acceptance stage." },
    { model: "PurchaseOrder", plain: "Read, with its goods receipts, for the material preparation stage." },
    { model: "Inspection", plain: "Read, with QC releases, for the inspection stage." },
    { model: "LabReport", plain: "Read, with lab letters, for the lab testing stage." },
    { model: "MTCDocument", plain: "Mill certificates attached to the order's purchase orders, read for the documentation stage." },
    { model: "DispatchNote", plain: "Read, with packing lists, for the dispatch stage." },
  ],
  rules: [
    {
      plain: "The tracker stores nothing of its own. It is recomputed from the source documents every time it is opened, so it cannot fall out of date.",
    },
    {
      plain: "Cancelled orders are left out of the list.",
    },
    {
      plain: "Each company sees only its own orders.",
      technical: "Company-scoped with `companyFilter(companyId)`.",
    },
  ],
  connections: [
    { slug: "orders", how: "Every tracked item is a sales order." },
    { slug: "po-acceptance", how: "Stage 2 reads the acceptance." },
    { slug: "purchase", how: "Stage 3 reads purchase orders and goods receipts." },
    { slug: "quality", how: "Stage 4 reads inspections and QC releases." },
    { slug: "lab", how: "Stage 5 reads lab letters and reports." },
    { slug: "mtc", how: "Stage 6 reads mill certificates." },
    { slug: "dispatch-finance", how: "Stage 7 reads packing lists and dispatch notes." },
  ],
  gaps: [
    "Some stages are approximations where no explicit field exists. In particular Material Preparation looks only at purchase orders, not at stock served from the warehouse, and Lab Testing assumes no lab work is needed when inspection is done and no lab letter exists.",
    "There is no client-facing view; the tracker is internal. The Client Status Report under Reports is the document sent to clients.",
  ],
  technical: [
    {
      heading: "How stages are computed",
      body: [
        "`GET /api/po-tracking/[id]` loads the sales order with its acceptance, purchase orders and GRNs, stock with inspections and QC releases, lab letters and reports, MTCs, packing lists and dispatch notes, then derives each stage's status, a one-line explanation and links. The list route computes a lighter summary per order.",
      ],
      files: ["src/app/api/po-tracking/route.ts", "src/app/api/po-tracking/[id]/route.ts", "src/app/(dashboard)/po-tracking/page.tsx", "src/app/(dashboard)/po-tracking/[id]/page.tsx"],
    },
  ],
};
