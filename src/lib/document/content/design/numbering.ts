import type { ModuleDesign } from "../types";

export const design: ModuleDesign = {
  slug: "numbering",
  hld: {
    nodes: [
      { id: "user", label: "Any user", sub: "Saves a new document", kind: "person", col: 0, row: 1, plain: "Nobody opens a numbering screen. Whoever saves a new quotation, order, invoice or any other document triggers it without noticing." },
      { id: "modules", label: "Every document module", sub: "Quotations, POs, GRNs, invoices...", kind: "module", col: 1, row: 1, plain: "About thirty places in the ERP create documents. Each one asks for the next number at the moment of the first save, never earlier, so an abandoned form never uses up a number." },
      { id: "numbering", label: "Document numbering", sub: "Hands out the next number", kind: "logic", col: 2, row: 1, plain: "Takes the document type and the company, finds that company's counter for the current {{FY|financial year}}, adds one and returns the formatted number such as `NPS/26/15213`." },
      { id: "counter", label: "Counters", sub: "One per company and document type", kind: "data", col: 3, row: 1, plain: "A small table holding, for each company and document type, the prefix, the last number used and the financial year it belongs to." },
      { id: "onboarding", label: "Company onboarding", sub: "Super admin console", kind: "module", col: 2, row: 0, plain: "When the platform operator creates a new customer company, a full set of counters starting at zero is created with it, so that company's first quotation is number 1 of its own series." },
      { id: "preview", label: "Number preview", sub: "Quotation and tender forms", kind: "screen", col: 1, row: 2, plain: "The quotation and tender forms show which number the document will probably get. It only reads the counter; the real number is given on save." },
      { id: "paper", label: "Printed documents", sub: "PDFs, emails", kind: "output", col: 3, row: 2, plain: "The number is printed on every PDF and quoted in every email, and it is what customers, vendors and auditors use to refer to the document." },
    ],
    edges: [
      { from: "user", to: "modules", label: "saves a document in" },
      { from: "modules", to: "numbering", label: "asks for the next number" },
      { from: "numbering", to: "counter", label: "adds one to" },
      { from: "onboarding", to: "counter", label: "creates" },
      { from: "preview", to: "counter", label: "reads, never changes" },
      { from: "modules", to: "paper", label: "prints the number on" },
    ],
  },
  lld: {
    nodes: [
      { id: "routes", label: "POST routes", sub: "~30 create endpoints", kind: "api", col: 0, row: 1, plain: "Every create endpoint (quotations, sales orders, purchase orders, GRNs, invoices and so on) calls the numbering function before inserting the new row.", technical: "31 route files under `src/app/api` import `generateDocumentNumber`.", files: ["src/app/api/quotations/route.ts", "src/app/api/dispatch/invoices/route.ts"] },
      { id: "gen", label: "generateDocumentNumber()", sub: "(type, companyId, tx?)", kind: "logic", col: 1, row: 1, plain: "The one function that hands out numbers. It works out the financial year, finds or creates the counter, increments it and formats the result.", technical: "The increment is done by the database (`currentNumber: { increment: 1 }`) and read back from the same statement, so two saves at the same moment never get the same number. Quotations and tenders share the `QUOTATION` counter (`QUOTATION_SERIES`).", files: ["src/lib/document-numbering.ts"] },
      { id: "fy", label: "getCurrentFinancialYear()", sub: "April to March", kind: "logic", col: 1, row: 0, plain: "Returns the Indian financial year for today, e.g. `2026-27`. A counter whose stored year is older is reset to zero on the first save of the new year.", technical: "Year rollover is a compare-and-set `updateMany` conditioned on the old `financialYear`, so a race at 1 April gives 1 to one save and 2 to the other." },
      { id: "format", label: "Formatter", sub: "prefix / year / number", kind: "logic", col: 2, row: 0, plain: "Quotations and tenders of the original company use a short year and start at 15,000 (`NPS/26/15213`). Everything else uses the full year and five digits (`PO/2026-27/00042`).", technical: "`QUOTATION_NUMBER_BASE = 15000`. Rows with `useStoredFormat = true` (onboarded companies) use their own prefix and no base offset." },
      { id: "seq", label: "DocumentSequence", sub: "table", kind: "data", col: 2, row: 1, plain: "One row per company and document type: prefix, current number, financial year, reset month, and whether to use the stored format.", technical: "`companyId` is nullable for legacy rows. Lookups use `companyId ?? null` because Prisma silently drops an `undefined` filter." },
      { id: "tx", label: "Caller's transaction", sub: "invoices, receipts", kind: "logic", col: 0, row: 2, plain: "Tax invoices and payment receipts pass their own database transaction in, so the number and the document are saved together: a failed save never uses up a number. Indian GST rules require an unbroken invoice series.", files: ["src/app/api/dispatch/invoices/route.ts", "src/app/api/dispatch/payments/route.ts"] },
      { id: "onboard", label: "onboardingSequences()", sub: "new company", kind: "logic", col: 3, row: 1, plain: "Builds one zeroed counter per document type for a company created from the console, with the `QTN` prefix for quotations instead of the original company's `NPS`.", files: ["src/lib/document-numbering.ts", "src/app/api/superadmin/companies/route.ts"] },
      { id: "previewApi", label: "GET /api/quotations/preview-number", sub: "read only", kind: "api", col: 3, row: 0, plain: "Tells the quotation form which number is likely next, without touching the counter.", files: ["src/app/api/quotations/preview-number/route.ts"] },
    ],
    edges: [
      { from: "routes", to: "gen", label: "call" },
      { from: "tx", to: "gen", label: "passes its transaction to" },
      { from: "gen", to: "fy", label: "checks the year with" },
      { from: "gen", to: "seq", label: "increments" },
      { from: "gen", to: "format", label: "formats with" },
      { from: "onboard", to: "seq", label: "creates rows in" },
      { from: "previewApi", to: "seq", label: "reads" },
    ],
  },
  themes: [
    {
      id: "first-build",
      title: "Running numbers for every document",
      summary: "The first version gave each document type its own prefix and a counter that restarts every financial year, and added credit and debit notes (CN, DBN) soon after.",
      commits: ["6c809ca072", "22953c2728", "5270e01686", "c45427711a", "e64223fc70"],
    },
    {
      id: "new-types",
      title: "Numbers for new modules",
      summary: "As purchase, MTC, alerts, tenders, supplier quotations and inspection preparation were built, each got its own prefix and series.",
      commits: ["a156d24ac2", "071bf30d92", "f09224924c", "3f263ca6c1", "bc6cfdfe17", "cd80c251da", "2254800f39"],
    },
    {
      id: "safe-save",
      title: "Fixed the quotation save error",
      summary: "Saving a draft quotation failed with a server error because the counter update ran inside a kind of database transaction the hosting database driver could not handle. The update was rewritten to be safe without it.",
      commits: ["0e359674c8"],
    },
    {
      id: "quotation-format",
      title: "Quotation numbers in the company's own format",
      summary: "Quotation numbers moved to the format the company already used on paper, `NPS/26/15041` onward, using the year the financial year starts in. A typo briefly made the prefix NPF; it was corrected, live data was repaired, and tenders were moved onto the quotation series.",
      commits: ["ba111dfb6e", "feef3615bc", "22a52bdcf2", "db13a65d93"],
    },
    {
      id: "per-company",
      title: "Each company gets its own numbers",
      summary: "A security review made the counter lookup strictly per company, and invoices and receipts moved to the gap-free path. When the ERP became multi-company, numbers became unique per company and new companies get their own zeroed counters on day one.",
      commits: ["f2fc4ebe9d", "10bfd3678b"],
    },
  ],
};
