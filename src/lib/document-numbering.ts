import type { Prisma } from "@prisma/client";
import { prisma } from "./prisma";

export type DocumentType =
  | "QUOTATION"
  | "SALES_ORDER"
  | "PURCHASE_REQUISITION"
  | "PURCHASE_ORDER"
  | "GRN"
  | "INSPECTION"
  | "NCR"
  | "QC_RELEASE"
  | "PACKING_LIST"
  | "DISPATCH_NOTE"
  | "INVOICE_DOMESTIC"
  | "INVOICE_EXPORT"
  | "RECEIPT"
  | "STOCK_ISSUE"
  | "CREDIT_NOTE"
  | "DEBIT_NOTE"
  | "CLIENT_PO"
  | "PO_ACCEPTANCE"
  | "WAREHOUSE_INTIMATION"
  | "INSPECTION_OFFER"
  | "LAB_REPORT"
  | "LAB_LETTER"
  | "RFQ"
  | "COMPARATIVE_STATEMENT"
  | "MTC_CERTIFICATE"
  | "TENDER"
  | "SUPPLIER_QUOTATION"
  | "INSPECTION_PREP";

export const PREFIXES: Record<DocumentType, string> = {
  QUOTATION: "NPS",
  SALES_ORDER: "SO",
  PURCHASE_REQUISITION: "PR",
  PURCHASE_ORDER: "PO",
  GRN: "GRN",
  INSPECTION: "INS",
  NCR: "NCR",
  QC_RELEASE: "QCR",
  PACKING_LIST: "PL",
  DISPATCH_NOTE: "DN",
  INVOICE_DOMESTIC: "INV",
  INVOICE_EXPORT: "EXP",
  RECEIPT: "REC",
  STOCK_ISSUE: "ISS",
  CREDIT_NOTE: "CN",
  DEBIT_NOTE: "DBN",
  CLIENT_PO: "CPO",
  PO_ACCEPTANCE: "POA",
  WAREHOUSE_INTIMATION: "MPR",
  INSPECTION_OFFER: "IOF",
  LAB_REPORT: "LR",
  LAB_LETTER: "LAB",
  RFQ: "RFQ",
  COMPARATIVE_STATEMENT: "CS",
  MTC_CERTIFICATE: "MTC",
  TENDER: "TND", // unused: tenders draw from the quotation series (see QUOTATION_SERIES)
  SUPPLIER_QUOTATION: "SQ",
  INSPECTION_PREP: "IPR",
};

export function getCurrentFinancialYear(): string {
  const now = new Date();
  const month = now.getMonth() + 1; // 1-12
  const year = now.getFullYear();
  // Indian FY: April to March
  const fyStartYear = month >= 4 ? year : year - 1;
  const fyEndYear = fyStartYear + 1;
  return `${fyStartYear}-${(fyEndYear % 100).toString().padStart(2, "0")}`;
}

function getShortFinancialYear(): string {
  const now = new Date();
  const month = now.getMonth() + 1;
  const year = now.getFullYear();
  const fyStartYear = month >= 4 ? year : year - 1;
  return (fyStartYear % 100).toString().padStart(2, "0");
}

const QUOTATION_NUMBER_BASE = 15000;

// Document types that draw from the quotation series, so their numbers run
// continuously with quotations instead of each keeping a separate counter.
const QUOTATION_SERIES: DocumentType[] = ["QUOTATION", "TENDER"];

export async function generateDocumentNumber(
  documentType: DocumentType,
  companyId?: string | null,
  // Pass the caller's transaction so a failed save does not use up a number
  // (GST invoices must be numbered without gaps).
  db: Prisma.TransactionClient = prisma
): Promise<string> {
  const currentFY = getCurrentFinancialYear();
  const isQuotationSeries = QUOTATION_SERIES.includes(documentType);
  const seriesType: DocumentType = isQuotationSeries ? "QUOTATION" : documentType;
  const prefix = PREFIXES[seriesType];

  // Find sequence for this company+documentType. `?? null` matters: passing
  // `undefined` would drop the companyId filter entirely and let findFirst
  // return an arbitrary company's counter.
  let sequence = await db.documentSequence.findFirst({
    where: { documentType: seriesType, companyId: companyId ?? null },
  });

  // A company onboarded from the console has its own counters (created by
  // onboardingSequences) and must never fall back to the shared legacy
  // counter: that is the original company's series, and drawing from it
  // would leave gaps in that company's numbers.
  const onboarded =
    !sequence &&
    !!companyId &&
    (await db.documentSequence.count({ where: { companyId, useStoredFormat: true } })) > 0;

  if (!sequence && !onboarded) {
    // Try legacy sequence without companyId
    sequence = await db.documentSequence.findFirst({
      where: { documentType: seriesType, companyId: null },
    });
  }

  if (!sequence) {
    // Auto-create sequence
    sequence = await db.documentSequence.create({
      data: onboarded
        ? onboardingSequenceData(companyId!, seriesType, currentFY)
        : {
            documentType: seriesType,
            prefix,
            currentNumber: 0,
            financialYear: currentFY,
            companyId: companyId || null,
          },
    });
  }

  let nextNumber: number | null = null;

  if (sequence.financialYear !== currentFY) {
    // Financial year changed, reset counter. Compare-and-set on the old year:
    // when two saves race at the rollover only one resets, the other increments.
    const reset = await db.documentSequence.updateMany({
      where: { id: sequence.id, financialYear: sequence.financialYear },
      data: { currentNumber: 1, financialYear: currentFY },
    });
    if (reset.count === 1) nextNumber = 1;
  }
  if (nextNumber === null) {
    // Increment in the database rather than writing back a number we read
    // earlier: two saves racing on the same counter would otherwise both be
    // handed the same document number and one would fail the unique index.
    const updated = await db.documentSequence.update({
      where: { id: sequence.id },
      data: { currentNumber: { increment: 1 } },
      select: { currentNumber: true },
    });
    nextNumber = updated.currentNumber;
  }

  // Onboarded companies: their own prefix, full FY, numbered from 1.
  if (sequence.useStoredFormat) {
    return `${sequence.prefix}/${currentFY}/${nextNumber.toString().padStart(5, "0")}`;
  }

  // Everything below is the original format, unchanged for existing counters.
  const fy = isQuotationSeries ? getShortFinancialYear() : currentFY;
  const displayNumber = isQuotationSeries ? nextNumber + QUOTATION_NUMBER_BASE : nextNumber;
  return `${prefix}/${fy}/${displayNumber.toString().padStart(5, "0")}`;
}

/**
 * Prefixes for companies onboarded from the console. Same as PREFIXES except
 * the quotation series, whose "NPS" prefix is the original company's own.
 */
export const ONBOARDED_PREFIXES: Record<DocumentType, string> = {
  ...PREFIXES,
  QUOTATION: "QTN",
  TENDER: "QTN",
};

function onboardingSequenceData(companyId: string, documentType: DocumentType, financialYear: string) {
  return {
    documentType,
    prefix: ONBOARDED_PREFIXES[documentType],
    currentNumber: 0,
    financialYear,
    companyId,
    useStoredFormat: true,
  };
}

/**
 * Counters for a newly onboarded company, one per series, starting at 0.
 * Created inside the onboarding transaction so the company's first document
 * is number 1 and never touches another company's counter.
 */
export function onboardingSequences(companyId: string) {
  const fy = getCurrentFinancialYear();
  const series = (Object.keys(PREFIXES) as DocumentType[]).filter((t) => !QUOTATION_SERIES.includes(t) || t === "QUOTATION");
  return series.map((t) => onboardingSequenceData(companyId, t, fy));
}
