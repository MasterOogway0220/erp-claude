import type { ModuleDoc } from "../types";

export const doc: ModuleDoc = {
  slug: "numbering",
  title: "Document Numbering",
  group: "Platform",
  summary:
    "Every document the company issues gets a unique running number, such as `NPS/26/15213` for a quotation or `PO/2026-27/00042` for a purchase order, restarting each financial year.",
  purpose: [
    "Customers, vendors and auditors refer to documents by number, often on the phone. Numbers must never repeat, should run in order, and restart at the beginning of each Indian {{FY|financial year}} (1 April).",
    "Each document type has its own short prefix, which is the company's own code and appears on the printed paper: NPS for quotations, CPO for client purchase orders, POA for PO acceptances, PO for purchase orders, GRN for goods receipts, INV for domestic invoices, and so on.",
    "Quotations and tenders share one series, because to the business they are the same run of numbers. That series starts at 15,000 so it continues from the numbers the company was already using on paper before the ERP existed.",
  ],
  whoUsesIt: "Nobody uses it directly. It runs automatically whenever any document is saved for the first time.",
  screens: [
    { name: "Upcoming number preview", path: "/quotations/create/standard", what: "The quotation and tender create forms show the number the next quotation is expected to get. It is a preview only; the real number is assigned on save." },
  ],
  flow: [
    {
      title: "Save a new document",
      plain: "When a new document is saved, the ERP takes the next number from that company's counter for that document type and financial year, and stamps it on the document.",
      technical: "`generateDocumentNumber(documentType, companyId?, db?)` in `src/lib/document-numbering.ts`. The increment happens inside the database (`currentNumber: { increment: 1 }`) and the new value is read back from the same statement, so two people saving at the same moment never get the same number.",
    },
    {
      title: "First document of a new financial year",
      plain: "The first document saved on or after 1 April starts the count again at 1 (quotations at 15,001). The reset happens on that first save, not on a schedule.",
      technical: "Compare-and-set: an `updateMany` conditioned on the row still holding the old `financialYear`. If two saves race at rollover, only one gets 1 and the other gets 2.",
    },
  ],
  data: [
    { model: "DocumentSequence", plain: "One counter per company and document type: the prefix, the current number and the financial year it belongs to." },
  ],
  rules: [
    {
      plain: "Formats: quotations and tenders use a short year and the 15,000 base (`NPS/26/15213`); everything else uses the full financial year and five digits from 1 (`PO/2026-27/00042`).",
    },
    {
      plain: "Each company has its own counters, so two customer companies both start at 1.",
      technical: "The lookup uses `companyId ?? null`, because Prisma drops an `undefined` filter entirely and would otherwise pick up another company's counter.",
    },
    {
      plain: "Tax invoices and payment receipts are numbered in the same database step as the save itself, so a failed save never burns a number. Indian {{GST}} rules require tax invoices to run in one unbroken series per year.",
      technical: "Callers that pass their transaction client: `api/dispatch/invoices` and `api/dispatch/payments`. Others call without it and can leave a gap if the insert fails.",
    },
    {
      plain: "Prefixes in use: NPS quotation, SO sales order, PR purchase requisition, PO purchase order, GRN goods receipt, INS inspection, NCR non-conformance, QCR QC release, PL packing list, DN dispatch note, INV domestic invoice, EXP export invoice, REC receipt, ISS stock issue, CN credit note, DBN debit note, CPO client PO, POA PO acceptance, MPR material preparation request, IOF inspection offer, LR lab report, LAB lab letter, RFQ request for quotation, CS comparative statement, MTC test certificate, SQ supplier quotation, IPR inspection preparation.",
    },
  ],
  connections: [
    { slug: "quotations", how: "Quotation numbers, shared with tenders." },
    { slug: "tenders", how: "Tenders draw from the quotation series; the TND prefix exists but is unused." },
    { slug: "dispatch-finance", how: "Invoices and receipts use the gap-free path." },
    { slug: "super-admin", how: "A newly onboarded company has no counters; each is created the first time that document type is saved." },
  ],
  gaps: [
    "Only invoices and receipts are protected against gaps. Other document types can skip a number if a save fails after the number was taken.",
    "If two people save the very first document of a brand-new type at the same instant, one save can fail. Seeding the counters in advance avoids this.",
    "Five-digit padding keeps formatting tidy up to 99,999 per year; quotations start at 15,000, leaving about 85,000.",
  ],
  technical: [
    {
      heading: "Implementation notes",
      body: [
        "`QUOTATION_SERIES = [\"QUOTATION\", \"TENDER\"]` both resolve to the `QUOTATION` counter; `QUOTATION_NUMBER_BASE = 15000`.",
        "`getCurrentFinancialYear()` returns e.g. `2026-27`; April to March.",
        "`/api/quotations/preview-number` reads the counter without incrementing. It must never be used to allocate a number.",
        "Pass `tx` from inside `prisma.$transaction` for any document with a legal numbering requirement; the counter row stays locked until the caller commits, so keep those transactions short.",
      ],
      files: ["src/lib/document-numbering.ts", "src/app/api/quotations/preview-number/route.ts", "src/app/api/dispatch/invoices/route.ts"],
    },
  ],
};
