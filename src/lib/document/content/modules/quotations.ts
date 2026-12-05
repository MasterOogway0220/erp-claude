import type { ModuleDoc } from "../types";

export const doc: ModuleDoc = {
  slug: "quotations",
  title: "Quotations",
  group: "Selling",
  summary:
    "The priced offer sent to a client in reply to an enquiry. Every order, delivery and invoice later traces back to a quotation.",
  purpose: [
    "A client sends an {{enquiry}}: a list of pipes, {{fitting|fittings}} or {{flange|flanges}} they need, with sizes and quantities. Sales staff answer it with a quotation: the same lines, each with a price, plus commercial terms such as delivery period, payment terms and validity. The quotation is printed as a {{PDF}} on the company letterhead and emailed to the client.",
    "There are two kinds. A standard quotation picks every line from the product catalogue (product, material, size such as {{NB}} and {{SCH}}). A non-standard quotation describes lines in free text, for fabricated or bought-in items the catalogue cannot describe. A third kind, the tender quotation, has its own module.",
    "Once a quotation has been sent, it is never edited in place, because the client already holds that version. Changes are made as a new {{revision}} (Rev.1, Rev.2 and so on) that shares the same quotation number.",
    "A line the company chooses not to supply can be marked as regret. It stays on the document so the client can match it to their enquiry, and prints REGRET where the price would be.",
  ],
  whoUsesIt:
    "Sales staff prepare quotations; a manager approves them before they go out. Management uses the list and statuses to follow open offers.",
  screens: [
    { name: "Quotations list", path: "/quotations", what: "All quotations, one row per quotation number (the latest revision). Tender records appear here too because they share the number series." },
    { name: "New quotation", path: "/quotations/create", what: "Choose Standard, Non-Standard or Tender Quotation." },
    { name: "Standard quotation form", path: "/quotations/create/standard", what: "Catalogue-based lines with past-price hints. The same page is the edit screen when opened with `?editId=`." },
    { name: "Non-standard quotation form", path: "/quotations/create/nonstandard", what: "Free-text lines identified by the customer's own item IDs. Also doubles as its edit screen." },
    { name: "Quotation detail", path: "/quotations/[id]", what: "Status actions, PDF, email, activity history and the revision chain." },
    { name: "Compare revisions", path: "/quotations/[id]/compare", what: "Side-by-side differences between two revisions." },
  ],
  flow: [
    {
      title: "Capture the enquiry as a draft",
      plain: "Sales enters the client, the client's enquiry number and the lines asked for. Prices can be left blank at this stage, because rates often arrive later.",
      technical: "A draft may be saved unpriced. `src/lib/quotations/pricing.ts` distinguishes a line nobody has priced (`unitRate` null), one quoted at zero on purpose, and a regret line (`isRegret`).",
    },
    {
      title: "Price the lines",
      plain: "For each line the form shows the price last quoted to this same client for the same item, so offers stay consistent.",
      technical: "Past quote matching in `src/lib/quotations/past-quote-match.ts`: only quotations actually given to the client count (not draft, pending, rejected or cancelled), and the item must match on product, material, additional spec and size.",
    },
    {
      title: "Set the offer terms",
      plain: "The terms block starts from the company's default offer terms or the customer's saved terms, and can be edited line by line: price basis, delivery, payment, validity, currency and so on.",
      technical: "Terms are stored as `QuotationTerm` rows. The structured payment and delivery fields on `Quotation` exist but the forms never fill them; downstream screens read the term rows instead (`src/lib/quotations/terms.ts`).",
    },
    {
      title: "Submit for approval",
      plain: "When every line is priced or marked regret, sales submits the quotation. The system refuses and names the missing lines if any are still unpriced.",
      technical: "Status moves DRAFT to PENDING_APPROVAL. The same price gate runs in the form and in the {{API}}.",
    },
    {
      title: "Approve or reject",
      plain: "A manager approves it, or rejects it back to draft with a remark.",
      technical: "Transitions are enforced by `VALID_QUOTATION_TRANSITIONS` in `src/app/api/quotations/[id]/route.ts`.",
    },
    {
      title: "Send to the client",
      plain: "The approved quotation is downloaded as a PDF or emailed directly from the system. Sending marks it as Sent, and earlier sent revisions are marked superseded.",
      technical: "`/api/quotations/[id]/email` only works for APPROVED or SENT quotations, writes a `QuotationEmailLog` row and needs SMTP settings configured to deliver.",
    },
    {
      title: "Revise if the client asks for changes",
      plain: "A revision copies the quotation into a new draft with the next revision number, so the old version stays exactly as the client received it.",
      technical: "`/api/quotations/[id]/revise` creates a row with the same `quotationNo`, `version + 1` and `parentQuotationId`. Item columns are copied by an explicit list, so a new `QuotationItem` column must be added there too.",
    },
    {
      title: "Record the outcome",
      plain: "A sent quotation is finally marked Won, Lost or Expired. A won quotation goes on to a client purchase order.",
    },
  ],
  data: [
    { model: "Quotation", plain: "The header: client, enquiry reference, category, currency, totals, status, revision number and who prepared and owns it." },
    { model: "QuotationItem", plain: "Each line: product or free-text description, size, quantity, unit rate, amount, and whether it is a regret line." },
    { model: "QuotationTerm", plain: "The commercial term rows printed under the lines." },
    { model: "QuotationEmailLog", plain: "A record of every email sent for the quotation." },
    { model: "ClientItemMaster", plain: "The customer's own item IDs from non-standard quotations, remembered so they are offered next time." },
    { model: "DocumentSequence", plain: "The counter that hands out quotation numbers." },
  ],
  rules: [
    {
      plain: "Quotation numbers are given per company and per financial year, and tenders share the same series.",
      technical: "`generateDocumentNumber('QUOTATION')` in `src/lib/document-numbering.ts`, prefix `NPS`. TENDER is listed in `QUOTATION_SERIES` so it draws from the same counter.",
    },
    {
      plain: "Prices may be blank in a draft, but every line must be priced, deliberately zero, or marked regret before approval.",
    },
    {
      plain: "The status path is fixed: Draft, Pending approval, Approved or Rejected, Sent, then Won, Lost or Expired. Won is final.",
    },
    {
      plain: "The person who prepared a quotation never changes. Reassigning the salesperson uses a separate Deal owner field.",
      technical: "`preparedById` is write-once. `dealOwnerId` is patched only when the form sends it (`src/lib/quotations/deal-owner.ts`); an earlier bug erased deal owners on ordinary edits.",
    },
    {
      plain: "A quotation's currency is never silently changed on edit. An export quotation in USD stays USD.",
      technical: "`resolveUpdateCurrency` in `src/lib/quotations/currency.ts` falls back to the stored currency, after an incident where a USD quotation was repriced to INR.",
    },
    {
      plain: "The list shows one row per quotation number, the latest revision; the detail page shows the whole history.",
      technical: "`collapseRevisions` in `src/lib/quotations/listing.ts`.",
    },
  ],
  connections: [
    { slug: "masters", how: "Lines pick products, materials and sizes from the catalogue; terms start from the Offer Terms master." },
    { slug: "tenders", how: "A tender can be turned into a standard or non-standard quotation, carrying its lines and terms across." },
    { slug: "client-po", how: "When the client orders, their PO is registered against this quotation, and the quantity still open is tracked against it." },
    { slug: "orders", how: "An order can also be created straight from a quotation on the Create Order screen." },
    { slug: "pdfs", how: "The standard quotation prints in the client's own QTN-Rev.2 landscape layout; the non-standard one prints portrait." },
    { slug: "numbering", how: "Quotation numbers come from the shared numbering service." },
  ],
  gaps: [
    "Approval is not restricted to managers today: role checks are switched off app-wide, so any signed-in user can approve.",
    "Email sending depends on SMTP settings in the hosting environment; without them the send fails with a message naming the missing settings.",
    "The standard and non-standard forms are two separate, very large pages that do almost the same thing, so shared behaviour has to be changed in both.",
  ],
  technical: [
    {
      heading: "Create and edit are one page",
      body: [
        "`?editId=` switches each create page into edit mode. Three guards exist because each was a real bug: an `editLoadedRef` so the form is populated only once per load, `staleTime: 0, gcTime: 0` on the edit query so a cached snapshot cannot revert saved changes, and reset effects that skip the initial load.",
        "Clients must send `null`, not `undefined`, for cleared optional fields: `JSON.stringify` drops `undefined`, and the API then cannot tell 'not editing' from 'clear it'.",
      ],
      files: ["src/app/(dashboard)/quotations/create/standard/page.tsx", "src/app/(dashboard)/quotations/create/nonstandard/page.tsx", "src/components/quotations/standard-items-editor.tsx"],
    },
    {
      heading: "API surface",
      body: [
        "List and create, detail with full update (PUT, which deletes and recreates items after spreading the original row) and status change (PATCH), revise, balance (quantity still open for partial client POs), compare, PDF, email, email log, activity, terms, past prices, material history, and a preview of the next number that does not consume it.",
      ],
      files: ["src/app/api/quotations/route.ts", "src/app/api/quotations/[id]/route.ts", "src/app/api/quotations/[id]/revise/route.ts", "src/app/api/quotations/[id]/balance/route.ts", "src/app/api/quotations/preview-number/route.ts"],
    },
    {
      heading: "Business rules as tested helpers",
      body: [
        "Pricing, listing, currency, terms, deal owner, display labels and past-quote matching each live in a small module under `src/lib/quotations/` with its own unit tests.",
      ],
      files: ["src/lib/quotations/pricing.ts", "src/lib/quotations/listing.ts", "src/lib/quotations/currency.ts", "src/lib/quotations/past-quote-match.ts", "src/lib/quotations/client-items.ts"],
    },
    {
      heading: "Printing",
      body: [
        "The PDF download is drawn with `@react-pdf/renderer` (`QuotationPDF`): the standard quotation on A4 landscape in the client's QTN-Rev.2 format, the non-standard one on A4 portrait. The emailed copy uses the HTML templates (`quotation-standard-template.ts`, `quotation-nonstandard-template.ts`) as the email body, so the two renderers must be kept in step.",
        "Term values pass through `cleanTermValue` at print time so a stored leading colon does not print twice.",
      ],
      files: ["src/lib/pdf/quotation-pdf.tsx", "src/app/api/quotations/[id]/pdf/route.tsx", "src/app/api/quotations/[id]/email/route.tsx", "src/lib/pdf/quotation-standard-template.ts", "src/lib/pdf/quotation-nonstandard-template.ts"],
    },
  ],
};
