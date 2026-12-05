import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";

vi.mock("./prisma", () => ({ prisma: {} }));

import { generateDocumentNumber, onboardingSequences, getCurrentFinancialYear } from "./document-numbering";

type Row = {
  id: string;
  documentType: string;
  prefix: string;
  currentNumber: number;
  financialYear: string;
  companyId: string | null;
  useStoredFormat: boolean;
};

/** An in-memory DocumentSequence table with just the calls the generator makes. */
function fakeDb(rows: Row[]) {
  let n = 0;
  const match = (r: Row, w: Record<string, unknown>) => Object.entries(w).every(([k, v]) => (r as never)[k] === v);
  return {
    rows,
    documentSequence: {
      findFirst: async ({ where }: { where: Record<string, unknown> }) => rows.find((r) => match(r, where)) ?? null,
      count: async ({ where }: { where: Record<string, unknown> }) => rows.filter((r) => match(r, where)).length,
      create: async ({ data }: { data: Omit<Row, "id" | "useStoredFormat"> & { useStoredFormat?: boolean } }) => {
        const row = { id: `new${++n}`, useStoredFormat: false, ...data };
        rows.push(row);
        return row;
      },
      updateMany: async () => ({ count: 0 }),
      update: async ({ where }: { where: { id: string } }) => {
        const r = rows.find((x) => x.id === where.id)!;
        r.currentNumber += 1;
        return { currentNumber: r.currentNumber };
      },
    },
  };
}

const FY = getCurrentFinancialYear();
const SHORT = FY.slice(2, 4);

describe("generateDocumentNumber", () => {
  beforeEach(() => vi.useFakeTimers({ toFake: ["Date"] }));
  afterEach(() => vi.useRealTimers());

  it("numbers an existing company exactly as before (original prefix, quotation base)", async () => {
    const db = fakeDb([
      { id: "q", documentType: "QUOTATION", prefix: "NPS", currentNumber: 41, financialYear: FY, companyId: "npipe", useStoredFormat: false },
      { id: "s", documentType: "SALES_ORDER", prefix: "SO", currentNumber: 9, financialYear: FY, companyId: "npipe", useStoredFormat: false },
    ]);
    expect(await generateDocumentNumber("QUOTATION", "npipe", db as never)).toBe(`NPS/${SHORT}/15042`);
    expect(await generateDocumentNumber("SALES_ORDER", "npipe", db as never)).toBe(`SO/${FY}/00010`);
  });

  it("still lets an existing company use the shared legacy counter", async () => {
    const db = fakeDb([
      { id: "legacy", documentType: "INVOICE_DOMESTIC", prefix: "INV", currentNumber: 99, financialYear: FY, companyId: null, useStoredFormat: false },
    ]);
    expect(await generateDocumentNumber("INVOICE_DOMESTIC", "npipe", db as never)).toBe(`INV/${FY}/00100`);
  });

  it("gives an onboarded company its own series from 1 and never touches the legacy counter", async () => {
    const legacy: Row = { id: "legacy", documentType: "INVOICE_DOMESTIC", prefix: "INV", currentNumber: 99, financialYear: FY, companyId: null, useStoredFormat: false };
    const db = fakeDb([legacy, ...onboardingSequences("acme").map((r, i) => ({ id: `a${i}`, ...r }))]);
    expect(await generateDocumentNumber("INVOICE_DOMESTIC", "acme", db as never)).toBe(`INV/${FY}/00001`);
    expect(await generateDocumentNumber("QUOTATION", "acme", db as never)).toBe(`QTN/${FY}/00001`);
    expect(legacy.currentNumber).toBe(99);
  });

  it("creates a missing counter for an onboarded company instead of borrowing the legacy one", async () => {
    const legacy: Row = { id: "legacy", documentType: "RFQ", prefix: "RFQ", currentNumber: 7, financialYear: FY, companyId: null, useStoredFormat: false };
    const db = fakeDb([legacy, { id: "a", documentType: "SALES_ORDER", prefix: "SO", currentNumber: 0, financialYear: FY, companyId: "acme", useStoredFormat: true }]);
    expect(await generateDocumentNumber("RFQ", "acme", db as never)).toBe(`RFQ/${FY}/00001`);
    expect(legacy.currentNumber).toBe(7);
  });
});

describe("onboardingSequences", () => {
  it("makes one counter per series, tenders sharing the quotation counter", () => {
    const rows = onboardingSequences("acme");
    const types = rows.map((r) => r.documentType);
    expect(types).toContain("QUOTATION");
    expect(types).not.toContain("TENDER");
    expect(new Set(types).size).toBe(types.length);
    expect(rows.every((r) => r.companyId === "acme" && r.useStoredFormat && r.currentNumber === 0)).toBe(true);
  });
});
