import type { ModuleDoc } from "../types";

export const doc: ModuleDoc = {
  slug: "po-acceptance",
  title: "P.O. Acceptance",
  group: "Selling",
  summary:
    "The company's formal letter confirming it accepts the client's purchase order, with a committed delivery date and named contacts.",
  purpose: [
    "After a client's {{PO}} is registered, the company replies with a PO acceptance: a letter on its letterhead saying which items it accepts, at what value, by what date it commits to deliver, and who the client should talk to for follow-up, quality and accounts.",
    "This is an important gate. Until the acceptance is issued, an order cannot be created and work on the order does not start. Issuing it is what tells the warehouse and the quality team that a new order is coming.",
    "The client often signs the acceptance and sends it back. That countersigned copy can be scanned and uploaded against the record.",
  ],
  whoUsesIt: "Sales and order-processing staff. The letter goes to the client's purchase department.",
  screens: [
    { name: "P.O. Acceptance list", path: "/po-acceptance", what: "All acceptances with their status." },
    { name: "New acceptance wizard", path: "/po-acceptance/create", what: "Three steps: Details and Contacts, Charges and Commercials, Review and Submit." },
    { name: "Acceptance detail", path: "/po-acceptance/[id]", what: "The issued acceptance, its PDF, email history and the upload for the client's countersigned copy." },
  ],
  flow: [
    {
      title: "Pick the client PO and dates",
      plain: "Staff choose the registered client PO and enter the acceptance date and the committed delivery date. The committed date is pre-filled from the client PO.",
      technical: "Seeded from `committedDeliveryDate`, falling back to the older `deliveryDate` field.",
    },
    {
      title: "Name the three contacts",
      plain: "The letter names a follow-up contact, a quality contact and an accounts contact, each with email and phone, so the client knows whom to call.",
      technical: "Stored on `POAcceptance` as `followUp*`, `quality*` and `accounts*` fields.",
    },
    {
      title: "Confirm charges and totals",
      plain: "The extra charges, their taxable ticks and the GST rate are loaded from the client PO and can be checked. The totals are recalculated exactly as the client PO calculates them, so both documents agree.",
      technical: "`cpoTotals` in `src/lib/calc/cpo-totals.ts`. Before 6 October 2026 a different helper taxed every charge regardless of the tick.",
    },
    {
      title: "Review and issue",
      plain: "On the last step staff review everything and submit. The system creates the acceptance and marks it Issued, then opens a preview from which the letter can be downloaded or emailed to the client.",
      technical: "Create (`POST /api/po-acceptance`), then `POST /api/po-acceptance/[id]/finalize` moves it from DRAFT to ISSUED and stamps `pdfGeneratedAt`. The PDF itself is rendered on request by the PDF route.",
    },
    {
      title: "The client PO moves to Accepted",
      plain: "Issuing the acceptance automatically marks the client PO as Accepted. This is what allows an order to be created from it.",
      technical: "`src/lib/po-acceptance/advance-cpo.ts` is called by all three paths that can issue (finalize, PUT and PATCH). It only advances a client PO that is still Registered or Draft, so re-saving never drags a later stage backwards.",
    },
    {
      title: "Quality and warehouse are alerted",
      plain: "Two alerts are raised: the quality team is asked to define the quality requirements for the order, and the stores team is told to begin material preparation.",
      technical: "`createAlert` with type `MATERIAL_PREPARATION` for roles QC and STORES. Alert failures do not block the issue.",
    },
    {
      title: "Upload the countersigned copy",
      plain: "When the client returns a signed copy, it is uploaded on the detail page and kept with the record.",
      technical: "`signedCopyPath`, `signedCopyName`, `signedCopyAt` on `POAcceptance`.",
    },
  ],
  data: [
    { model: "POAcceptance", plain: "The acceptance: number, client PO, acceptance and committed delivery dates, charges and totals, the three contacts, status and the signed copy." },
    { model: "POAcceptanceEmailLog", plain: "A record of every time the letter was emailed." },
    { model: "ClientPurchaseOrder", plain: "The order being accepted; each client PO can have only one acceptance." },
    { model: "Alert", plain: "The notifications raised for quality and stores on issue." },
  ],
  rules: [
    {
      plain: "One client PO has at most one acceptance.",
      technical: "`clientPurchaseOrderId` is unique on `POAcceptance`.",
    },
    {
      plain: "An order cannot be created until the acceptance is Issued.",
      technical: "`POST /api/sales-orders/from-cpo` refuses unless `poAcceptance.status` is ISSUED.",
    },
    {
      plain: "Every way of issuing an acceptance advances the client PO the same way.",
      technical: "This rule was once implemented on only one of three routes, so orders silently could not proceed. It now lives in one tested function.",
    },
    {
      plain: "The letter prints only the terms ticked on the client PO, and a non-standard line prints its own description rather than the words Non-Standard Item.",
      technical: "`src/lib/po-acceptance/letter.ts` builds the data for both the PDF and the email so they cannot drift apart.",
    },
    {
      plain: "Acceptance numbers are given per company and financial year with the prefix POA.",
    },
  ],
  connections: [
    { slug: "client-po", how: "Every acceptance is against one registered client PO, and moves it to Accepted." },
    { slug: "orders", how: "An issued acceptance is the gate for creating the order." },
    { slug: "alerts", how: "Issuing raises alerts for the quality and stores teams." },
    { slug: "quality", how: "The quality team's next step is defining the order's quality requirements." },
    { slug: "pdfs", how: "The acceptance letter is generated as a PDF and emailed." },
  ],
  gaps: [
    "Alerts are addressed to roles, but role enforcement is switched off app-wide, so who actually sees them depends on the Alerts screen rather than on permissions.",
    "Emailing depends on SMTP settings in the hosting environment.",
  ],
  technical: [
    {
      heading: "Routes",
      body: [
        "List and create, detail (GET, PUT, PATCH), finalize, PDF, email and email log. The letter content is shared between the PDF and email routes through one Prisma include and one mapper.",
      ],
      files: ["src/app/api/po-acceptance/route.ts", "src/app/api/po-acceptance/[id]/route.ts", "src/app/api/po-acceptance/[id]/finalize/route.ts", "src/app/api/po-acceptance/[id]/pdf/route.tsx", "src/app/api/po-acceptance/[id]/email/route.tsx"],
    },
    {
      heading: "Shared logic",
      body: [
        "`advance-cpo.ts` holds the status rule, `letter.ts` the letter data and summary rows (material value, each non-zero charge, CGST and SGST at half rate or IGST at full rate, round off).",
      ],
      files: ["src/lib/po-acceptance/advance-cpo.ts", "src/lib/po-acceptance/letter.ts", "src/lib/pdf/po-acceptance-pdf.tsx", "src/lib/pdf/po-acceptance-template.ts", "src/app/(dashboard)/po-acceptance/create/page.tsx"],
    },
  ],
};
