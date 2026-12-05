import type { ModuleDoc } from "../types";

export const doc: ModuleDoc = {
  slug: "pdfs",
  title: "Printed Documents, PDFs and Email",
  group: "Platform",
  summary:
    "How the ERP turns a quotation, order, invoice or certificate into a formatted {{PDF}} that matches the company's paper formats, and how it emails documents to customers.",
  purpose: [
    "In this trade the paper matters as much as the data. A customer judges a supplier by the quotation they receive, an inspector signs against an inspection offer, and the {{MTC}} travels with the steel. The ERP therefore produces each outgoing document in a fixed, printable layout, several of which copy the client's own existing formats (for example the standard quotation follows their QTN-Rev.2 layout).",
    "Most documents have a Download PDF button. Some can also be emailed from inside the ERP: quotations, PO acceptance letters, invoices, the client status report and the dispatch dossier (the bundle of documents that goes with a shipment).",
    "Since August 2026 PDFs are drawn directly by the server in a few seconds. Before that the ERP started a hidden web browser for each PDF, which was slow and added about 50 MB to every server start; that approach was removed.",
  ],
  whoUsesIt: "Sales (quotations, acceptance letters, client status), purchase (purchase orders), stores (issue slips, packing lists), quality (inspection offers, lab letters, MTCs), accounts (invoices).",
  screens: [
    { name: "Download PDF buttons", path: "(on each document's view page)", what: "Generate and download the PDF for that document." },
    { name: "Email dialogs", path: "(quotation, PO acceptance, invoice, client status, dispatch dossier)", what: "Enter recipient, CC, subject and message, then send." },
  ],
  flow: [
    {
      title: "Open the document and press Download PDF",
      plain: "The server reads the document and your company's letterhead details, lays the page out and returns the PDF. Amounts and the amount in words are taken as saved on the document, so an old document prints the same way it did when issued.",
      technical: "Each `/api/**/[id]/pdf/route.tsx` loads the record, builds a `CompanyInfo` block, and calls `renderToBuffer()` from `@react-pdf/renderer` with a document component from `src/lib/pdf/`. Responses are `application/pdf` with `Cache-Control: no-store`. These routes are given 60 s and 1 GB in `vercel.json`.",
    },
    {
      title: "Email it",
      plain: "For invoices, the client status report and the dispatch dossier, the PDF is attached to the email. For quotations and PO acceptance letters, the formatted document is placed in the body of the email itself.",
      technical: "Invoice, client-status and dossier email routes render the PDF with `renderToBuffer` and attach it. The quotation email embeds HTML from `quotation-standard-template.ts` / `quotation-nonstandard-template.ts`; the PO acceptance email embeds `po-acceptance-template.ts`. All mail goes through `mailer()` in `src/lib/mailer.ts`.",
    },
    {
      title: "Delivery is logged",
      plain: "Each send is recorded with whether it succeeded, so you can see what was emailed to whom. Sending the same quotation to the same address with the same subject twice within a minute is refused, to stop double-clicks mailing a customer twice.",
      technical: "`QuotationEmailLog`, `InvoiceEmailLog`, `POAcceptanceEmailLog`. The 60-second duplicate guard is in `api/quotations/[id]/email`.",
    },
  ],
  data: [
    { model: "QuotationEmailLog / InvoiceEmailLog / POAcceptanceEmailLog", plain: "One row per email attempt: recipient, subject, success or failure, when." },
    { model: "CompanyMaster", plain: "Supplies the letterhead: name, address, GSTIN, contact details and logo." },
  ],
  rules: [
    {
      plain: "Letterhead always comes from the company record, never from code, because several companies share the system.",
    },
    {
      plain: "Missing values print as a dash, never as blank or \"undefined\", so a reader can tell \"not applicable\" from a fault.",
    },
    {
      plain: "Email needs the mail server settings to be configured. If they are missing, sending fails with a message naming what is missing rather than failing silently.",
      technical: "`SMTP_USER` and `SMTP_PASS` required; `SMTP_HOST` defaults to `smtp.gmail.com`, `SMTP_PORT` to 587; TLS mode is derived from the port (465 implicit TLS, otherwise STARTTLS) to avoid a silent hang.",
    },
    {
      plain: "Emails sent by the sandbox demo login are never actually delivered.",
    },
  ],
  connections: [
    { slug: "quotations", how: "Standard and non-standard quotation PDFs and email." },
    { slug: "po-acceptance", how: "PO acceptance letter PDF and email." },
    { slug: "purchase", how: "Purchase order PDF." },
    { slug: "inventory", how: "Stock issue slip PDF (also available as a printable web page)." },
    { slug: "quality", how: "Inspection offer sheets and lab letters." },
    { slug: "mtc", how: "MTC certificate PDF." },
    { slug: "dispatch-finance", how: "Packing list, invoice, dispatch bundle and dossier PDFs." },
    { slug: "reports", how: "Client status report PDF and email." },
    { slug: "sandbox", how: "Mail is faked for the sandbox login." },
  ],
  gaps: [
    "The quotation exists in two layout implementations: the PDF component used for downloads and the HTML template used in the email body. A layout change has to be made in both.",
    "PDFs still carry the original customer's (NPipe's) look in places; replacing it with each customer's own logo and name on PDFs is listed as pending in the SaaS plan.",
    "Older notes in `docs/code/src/lib/pdf/README.md` describe the removed headless-browser approach and may be out of date.",
  ],
  technical: [
    {
      heading: "Two rendering paths",
      body: [
        "Primary: React components built on `@react-pdf/renderer` (`*-pdf.tsx`), with shared building blocks in `primitives.tsx` and a common bordered-form frame in `bordered-doc.tsx`. react-pdf has no table rowspan, so merged cells (for example in the MTC mechanical table) are fixed-height cells beside stacks of rows.",
        "Secondary: HTML string templates (`*-template.ts`) still used for email bodies (quotation, PO acceptance), the client status report screen, and the issue slip's printable page (`?format=html`, wrapped by `print-wrapper.ts`, which calls the browser's own print).",
        "The change from headless Chromium (Puppeteer plus `@sparticuz/chromium`) to react-pdf was commit c96e8d0 on 23 August 2026, which also merged the dispatch bundle into the dossier document.",
      ],
      files: [
        "src/lib/pdf/quotation-pdf.tsx",
        "src/lib/pdf/primitives.tsx",
        "src/lib/pdf/bordered-doc.tsx",
        "src/lib/pdf/invoice-pdf.tsx",
        "src/lib/pdf/dossier-pdf.tsx",
        "src/lib/pdf/print-wrapper.ts",
        "src/lib/mailer.ts",
        "vercel.json",
      ],
    },
  ],
};
