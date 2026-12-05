import type { ModuleDoc } from "../types";

export const doc: ModuleDoc = {
  slug: "dispatch-finance",
  title: "Dispatch and Finance",
  group: "Money and reporting",
  summary:
    "Packing and shipping the material, issuing the tax invoice and the client's document pack, and recording the money that comes back.",
  purpose: [
    "This is the end of the order. Material that has been reserved, inspected and released is packed, loaded onto a truck and sent with its paperwork. The paperwork matters as much as the pipe: the client expects a {{packing-list|packing list}}, a tax {{invoice}} and a dossier proving the material is what was ordered.",
    "The chain is: packing list (what is in each bundle), dispatch note (the shipment: vehicle, transporter, LR or lorry receipt number, e-way bill number, delivery address), invoice (the bill, with {{GST}}), and payment receipts against that invoice. Adjustments after the fact are made with {{credit-note|credit notes}} and {{debit-note|debit notes}}.",
    "The dispatch dossier is the most valuable output: one PDF that compiles the client PO, the PO acceptance, every mill certificate, inspection and TPI report, lab report, length tally, packing list and invoice for the shipment.",
  ],
  whoUsesIt:
    "Dispatch and logistics staff (packing lists and dispatch notes), accounts (invoices, credit and debit notes, payments, bank reconciliation), and sales staff who send the dossier to the client.",
  screens: [
    { name: "Packing Lists", path: "/dispatch", what: "Packing lists per sales order. Created at `/dispatch/packing-lists/create`; printable as a PDF." },
    { name: "Dispatch Notes", path: "/dispatch?tab=dispatch-notes", what: "Shipments, each linked to a packing list. The detail page offers the dispatch bundle PDF and the dossier." },
    { name: "Dispatch dossier", path: "/dispatch/dispatch-notes/[id]/dossier", what: "Checks which mandatory documents exist, then compiles the client's proof pack as one PDF; can also email it." },
    { name: "Invoices", path: "/dispatch?tab=invoices", what: "Domestic, export and proforma invoices. Created from a dispatch note at `/dispatch/invoices/create`; PDF, email and an e-invoice JSON download on the detail page." },
    { name: "Credit Notes", path: "/dispatch/credit-notes/create", what: "Reduce what a client owes against an existing invoice." },
    { name: "Debit Notes", path: "/dispatch/debit-notes/create", what: "Increase what a client owes against an existing invoice." },
    { name: "Payments", path: "/dispatch?tab=payments", what: "Payment receipts against invoices, created at `/dispatch/payments/create`." },
    { name: "Bank Reconciliation", path: "/dispatch/bank-reconciliation", what: "Match recorded payment receipts with entries on the bank statement." },
  ],
  flow: [
    {
      title: "Pack the material",
      plain:
        "A packing list is made for a sales order, listing the stock lines going out: heat, size, material, metres and pieces, bundle number, gross and net weight, marking. It can only be made once the client's PO has been formally accepted.",
      technical: "`POST /api/dispatch/packing-lists` refuses unless `SalesOrder.poAcceptanceStatus` is `ACCEPTED`, and checks each stock line is `RESERVED` or `ACCEPTED`.",
    },
    {
      title: "Ship it",
      plain:
        "A dispatch note records the shipment for that packing list: warehouse, delivery address, vehicle number, transporter, LR number and date, destination, e-way bill number. Creating it is the moment stock leaves the books: fully used stock becomes dispatched, any remainder goes back to accepted.",
      technical: "`POST /api/dispatch/dispatch-notes` runs in a transaction: creates `DispatchNote`, then per packing-list line sets `DISPATCHED` (quantity zero) or back to `ACCEPTED` (remainder).",
    },
    {
      title: "Compile the dossier",
      plain:
        "The dossier screen checks that the five mandatory documents exist: client PO, PO acceptance, at least one mill certificate, at least one inspection report, and an invoice. If something is missing it says what, and can still be forced. It then produces one PDF, which can also be emailed to the client. A lighter dispatch bundle PDF prints whatever exists, to travel with the goods.",
      technical: "`buildDossierData()` and `computeDossierReadiness()` in `src/lib/pdf/dossier-data.ts`. Dossier GET returns 409 on missing documents unless `?force=true`.",
    },
    {
      title: "Raise the invoice",
      plain:
        "An invoice is created from the dispatch note. A domestic invoice shows GST split into central and state tax (CGST and SGST) for a buyer in the same state, or a single integrated tax (IGST) for a buyer in another state, plus TCS and round-off. Export invoices carry no GST. Domestic and export invoices are numbered in separate series with no gaps.",
      technical:
        "`POST /api/dispatch/invoices`. The number is allocated inside the same transaction as the create (`INVOICE_DOMESTIC` or `INVOICE_EXPORT`), so a failed save does not burn a number.",
    },
    {
      title: "Send it",
      plain: "The invoice prints as a {{PDF}} and can be emailed to the client with the PDF attached. Each email is logged.",
      technical: "`/api/dispatch/invoices/[id]/pdf` and `/email`; email goes through `src/lib/mailer.ts` and writes `InvoiceEmailLog`.",
    },
    {
      title: "Adjust if needed",
      plain:
        "If an amount needs reducing (a return, a rate correction) a credit note is raised against the original invoice; if it needs increasing, a debit note. Neither can be raised against a cancelled invoice.",
      technical: "Credit and debit notes are `Invoice` rows with `invoiceType` `CREDIT_NOTE` / `DEBIT_NOTE` and `originalInvoiceId`, numbered in their own series.",
    },
    {
      title: "Record payment",
      plain:
        "When the client pays, a payment receipt is recorded against the invoice: amount, mode (RTGS, NEFT, cheque, DD, LC, TT, cash), reference and any tax deducted at source (TDS). The invoice becomes partly paid or paid.",
      technical: "`POST /api/dispatch/payments`. Invoice status `DRAFT -> SENT -> PARTIALLY_PAID -> PAID`, or `CANCELLED`.",
    },
    {
      title: "Reconcile with the bank",
      plain: "Accounts match recorded receipts against the bank statement to confirm the money really arrived.",
    },
  ],
  data: [
    { model: "PackingList", plain: "A packing list for a sales order and its lines (`PackingListItem`) with heat, quantity, bundle and weights." },
    { model: "DispatchNote", plain: "A shipment: packing list, sales order, address, vehicle, transporter, LR and e-way bill numbers." },
    { model: "Invoice", plain: "Invoices, proformas, credit notes and debit notes, with lines (`InvoiceItem`), tax split, totals, amount in words and status." },
    { model: "PaymentReceipt", plain: "Money received against one invoice: amount, TDS, mode, reference and date." },
    { model: "InvoiceEmailLog", plain: "A record of each invoice email sent." },
    { model: "TransporterMaster", plain: "Transport companies used on dispatch notes." },
  ],
  rules: [
    { plain: "No packing list until the client's PO has been accepted." },
    { plain: "Dispatch is the last point stock moves; after it, stock is dispatched." },
    {
      plain: "Invoice numbers have no gaps within a financial year, because tax authorities and auditors ask about missing numbers.",
    },
    {
      plain: "A payment cannot be more than what is still owed on the invoice (with a one-paisa tolerance), must be for the invoice's own customer, and a bank reference cannot be used twice.",
      technical: "400 on overpayment or customer mismatch; 409 if the same reference is already on another receipt, or if an identical receipt was saved on this invoice in the last 60 seconds (double-click protection).",
    },
    {
      plain: "An invoice moves forward only: draft, sent, partly paid, paid. Cancelled is final.",
      technical: "Transition map in `src/app/api/dispatch/invoices/[id]/route.ts`.",
    },
    { plain: "The dossier must contain client PO, PO acceptance, at least one MTC, at least one inspection report and an invoice, unless deliberately forced." },
    {
      plain: "Totals are calculated by the server when the invoice is saved and stored, including the amount in words, so an old invoice never changes if the formatting code changes.",
      technical: "Tax and total computed in `POST /api/dispatch/invoices`; words from `numberToWords` in `src/lib/amount-in-words.ts` unless supplied.",
    },
  ],
  connections: [
    { slug: "orders", how: "Packing lists and dispatch notes are made against a sales order." },
    { slug: "po-acceptance", how: "A packing list needs the client PO to be accepted first; the acceptance goes into the dossier." },
    { slug: "inventory", how: "Dispatch moves reserved stock to dispatched." },
    { slug: "quality", how: "Inspection and TPI reports go into the dossier." },
    { slug: "mtc", how: "Mill certificates for each dispatched heat go into the dossier." },
    { slug: "lab", how: "Lab reports go into the dossier." },
    { slug: "reports", how: "Invoices and payments drive the customer ageing and client status reports." },
    { slug: "numbering", how: "Invoices, credit notes and debit notes each have their own number series." },
  ],
  gaps: [
    "The GST split is decided by comparing the customer's state with a fixed home state of Maharashtra, and uses the first line's tax rate for the whole invoice. That fits the first customer but not a company based in another state, and not invoices with mixed tax rates. The e-invoice payload also hard-codes the seller state code 27.",
    "The e-invoice JSON for the government portal can be generated and downloaded, but nothing submits it, and no IRN or QR code is stored. An invoice that legally needs an e-invoice has to be registered on the portal by hand.",
    "Bank reconciliation is kept only in the browser that did it (local storage). It is not saved to the server, so another user or another computer will not see it.",
    "Emailing invoices and dossiers needs SMTP settings; the code docs record these as not configured in production at the time of writing.",
    "Some dispatch routes (dossier, bundle, packing list and sales order look-ups when creating a dispatch note) find records by id without also checking the active company. They are flagged for review in the code docs.",
  ],
  technical: [
    {
      heading: "Routes",
      body: [
        "Everything is under `src/app/api/dispatch/`. Dispatch notes and payments write inside `$transaction`. Invoices allocate their number inside the create transaction so the counter rolls back on failure.",
        "Payment POST loads the invoice within the caller's company first; earlier it looked the invoice up by id alone, so a receipt could be recorded against another company's invoice.",
      ],
      files: [
        "src/app/api/dispatch/packing-lists/route.ts",
        "src/app/api/dispatch/dispatch-notes/route.ts",
        "src/app/api/dispatch/invoices/route.ts",
        "src/app/api/dispatch/invoices/[id]/route.ts",
        "src/app/api/dispatch/invoices/[id]/e-invoice/route.ts",
        "src/app/api/dispatch/payments/route.ts",
      ],
    },
    {
      heading: "Documents",
      body: [
        "PDFs (packing list, invoice, dossier, bundle) are rendered in the server process with `@react-pdf/renderer`; no browser binary is involved. `@react-pdf/renderer` has no rowspan or colspan, so the dossier groups rows by heat itself.",
        "`dossier-data.ts` reads the whole chain once and finds the client PO by two strategies (through the quotation, then by PO number) because there is no direct link from the dispatch chain to it.",
      ],
      files: [
        "src/lib/pdf/dossier-data.ts",
        "src/lib/pdf/dossier-pdf.tsx",
        "src/lib/pdf/invoice-pdf.tsx",
        "src/lib/pdf/packing-list-pdf.tsx",
        "src/lib/business-logic/e-invoice-generator.ts",
        "src/lib/amount-in-words.ts",
        "src/lib/mailer.ts",
      ],
    },
  ],
};
