import type { ModuleDoc } from "../types";

export const doc: ModuleDoc = {
  slug: "orders",
  title: "Orders (sales orders)",
  group: "Selling",
  summary:
    "The order under execution: what the client bought, what must be done to each line, which stock serves it, and what still has to be bought.",
  purpose: [
    "Once a client's PO has been accepted, the company opens an internal order, called a sales order or {{SO}}. It is the hub of execution: the warehouse, purchase, quality and dispatch teams all work against it.",
    "Supplying the right pipe is only part of the job. Clients also ask for extra work on each line: third-party inspection ({{TPI}}), lab tests, {{NDT}}, coating, galvanising, colour coding, marking on the pipe. The order captures all of that line by line, because it decides what paperwork the client receives at the end.",
    "The order also decides where the material comes from. Stock already in the warehouse is allotted to the order, each piece carrying its {{heat|heat number}} so the client's order is tied to specific mill certificates. Whatever cannot be served from stock is turned into a purchase requisition ({{PR}}) automatically.",
  ],
  whoUsesIt:
    "Order-processing (sales coordination) staff run the wizard. Stores, purchase and quality teams act on what it produces.",
  screens: [
    { name: "Orders list", path: "/sales", what: "All sales orders with status, with the sales summary figures shown above the list. The old `/sales/dashboard` address now redirects here." },
    { name: "Create order", path: "/sales/create", what: "Create an order directly from a quotation (lines and terms pre-filled, regret lines left out) or from a tender's lines (`?tenderId=`)." },
    { name: "Order detail", path: "/sales/[id]", what: "The order, its lines and everything raised against it." },
    { name: "Process order wizard", path: "/sales/[id]/process", what: "Four stages: Review, Process, Allotment and Ready." },
    { name: "Reserve stock", path: "/sales/[id]/reserve-stock", what: "Reserve specific stock against order lines." },  ],
  flow: [
    {
      title: "Create the order from the accepted client PO",
      plain: "From an accepted client PO, the order is created in one step and inherits the lines, the client's line numbers and item codes, the delivery address, the delivery period and the signed PO copy.",
      technical: "`POST /api/sales-orders/from-cpo` refuses unless the PO acceptance is ISSUED, and refuses a second non-cancelled order for the same client PO. Numbered with prefix SO.",
    },
    {
      title: "Review the client PO against the quotation",
      plain: "The first wizard stage puts the client's PO next to the quotation, line by line, and flags any difference in quantity, rate or amount so it is looked at before work starts. The order can be edited here.",
      technical: "`poVsQuotation` in `src/lib/calc/po-vs-quotation.ts` compares each order line with the quoted line it came from (`SalesOrderItem.quotationItemId`), summing split lines. Older orders without the link fall back to pairing by line number.",
    },
    {
      title: "Set the quality requirements per line",
      plain: "For every line, staff record what must be done beyond supplying the material: TPI or in-house inspection, which lab tests and who performs them, NDT, PMI, hydro and visual inspection witness percentages, coating, galvanising, screwed ends, colour coding and the marking stencilled on the pipe.",
      technical: "Saved as `OrderProcessingItem` via `/api/sales-orders/[id]/processing`. The order-level `orderInspectionType` (TPI/client QA or in-house QA) is the default for lines. Picklists come from `src/lib/constants/order-processing.ts`.",
    },
    {
      title: "Allot stock",
      plain: "Staff assign physical stock from the warehouse to each line. The system works out what is short.",
      technical: "`/api/sales-orders/[id]/allotment/analyze` then `POST /allotment`.",
    },
    {
      title: "Tell the warehouse",
      plain: "Allotment produces a material preparation request to the warehouse, listing what to prepare and the inspection and testing each line needs.",
      technical: "Creates a `WarehouseIntimation` (prefix MPR).",
    },
    {
      title: "Raise a purchase requisition for the shortfall",
      plain: "Whatever stock could not cover becomes a purchase requisition automatically, carrying the line's technical requirements so purchase does not buy material that cannot pass the client's inspection.",
      technical: "`src/lib/business-logic/auto-pr-generation.ts` creates a PR of type AGAINST_SO; `PRItem.technicalRequirements` is a text snapshot taken at that moment.",
    },
    {
      title: "Reserve stock",
      plain: "Specific stock can be reserved so nobody else sells it. Reserved stock is set aside until it is dispatched or released.",
      technical: "`/api/sales-orders/[id]/reserve` creates `StockReservation` rows and moves stock to RESERVED. Business refusals (not enough stock) return 400 with a message; other faults return a generic 500.",
    },
    {
      title: "Execute and dispatch",
      plain: "Quality, warehouse and dispatch now work against the order. As dispatch notes are raised, the order moves to Partially dispatched, then Fully dispatched, and can finally be closed.",
      technical: "Status transitions are listed in `src/app/api/sales-orders/[id]/route.ts`; dispatch-note creation sets the dispatched statuses.",
    },
  ],
  data: [
    { model: "SalesOrder", plain: "The order: client, client PO, quotation, delivery address and period, order inspection type, status and processing status." },
    { model: "SalesOrderItem", plain: "Each line, with the client's line number and item code and a link to the quoted line." },
    { model: "OrderProcessingItem", plain: "The per-line quality and finishing requirements." },
    { model: "StockReservation", plain: "Stock set aside for the order." },
    { model: "WarehouseIntimation", plain: "The material preparation request sent to the warehouse." },
    { model: "PurchaseRequisition", plain: "The requisition raised automatically for the shortfall." },
  ],
  rules: [
    {
      plain: "One client PO gives one order. A second order for the same client PO is refused unless the first was cancelled.",
    },
    {
      plain: "An order cannot be created from a client PO whose acceptance has not been issued.",
    },
    {
      plain: "Status path: Open, Partially dispatched, Fully dispatched, Closed. An order can be cancelled while open or partly dispatched.",
    },
    {
      plain: "Regret lines on a quotation (lines the company declined) are never copied onto an order.",
    },
    {
      plain: "The requirements written on a requisition are a snapshot. Changing the order's processing later does not rewrite a requisition that has already gone out.",
    },
  ],
  connections: [
    { slug: "po-acceptance", how: "An issued acceptance is the gate for creating the order." },
    { slug: "client-po", how: "The order inherits lines, addresses, delivery period and the signed PO copy." },
    { slug: "inventory", how: "Allotment and reservation draw on warehouse stock; a material preparation request goes to the warehouse." },
    { slug: "purchase", how: "Shortfall becomes a purchase requisition with the technical requirements attached." },
    { slug: "quality", how: "The per-line requirements drive inspection, inspection offers and the final dossier." },
    { slug: "lab", how: "Lab letters can be raised from a processing line." },
    { slug: "dispatch-finance", how: "Packing lists, dispatch notes and invoices are raised against the order." },
    { slug: "order-tracking", how: "The tracking dashboard reads the order and everything hanging off it." },
  ],
  gaps: [
    "Stock reservation is stateful: abandoning the wizard part-way or re-running allotment can leave reservations behind that need releasing by hand.",
    "Several order routes rely on the parent record for company scoping rather than filtering by company directly; this is part of the data-separation hardening still in progress.",
  ],
  technical: [
    {
      heading: "The order wizard",
      body: [
        "Four files, about 3,700 lines, the heaviest UI in the application. `OrderWizard.tsx` is the shell; `ReviewStep`, `ProcessStep` (about 1,700 lines) and `AllotmentStep` (about 1,100 lines) are the stages. Read the step you are changing; they do not share conventions.",
        "Processing values from picklists are persisted as text, so renaming a picklist value orphans existing rows.",
      ],
      files: ["src/components/order-wizard/OrderWizard.tsx", "src/components/order-wizard/ReviewStep.tsx", "src/components/order-wizard/ProcessStep.tsx", "src/components/order-wizard/AllotmentStep.tsx", "src/lib/constants/order-processing.ts"],
    },
    {
      heading: "Routes",
      body: [
        "List and create, from-cpo, detail with edit and status, processing (per line, with a lab letter route), QAP (the order-level quality plan and inspection regime), allotment and its analysis, reservation and PR generation.",
      ],
      files: ["src/app/api/sales-orders/from-cpo/route.ts", "src/app/api/sales-orders/[id]/route.ts", "src/app/api/sales-orders/[id]/processing/route.ts", "src/app/api/sales-orders/[id]/allotment/route.ts", "src/app/api/sales-orders/[id]/reserve/route.ts", "src/app/api/sales-orders/[id]/qap/route.ts"],
    },
    {
      heading: "Requirements reach purchase as well as the warehouse",
      body: [
        "The processing configuration is read once at allotment and used twice: to set the warehouse intimation's inspection and testing statuses, and to stamp each requisition line's technical requirements. Before that, purchase saw only product, material and size, and non-compliance surfaced only at goods receipt.",
      ],
      files: ["src/lib/business-logic/auto-pr-generation.ts", "src/lib/business-logic/technical-requirements.ts", "src/lib/quality/qap.ts"],
    },
  ],
};
