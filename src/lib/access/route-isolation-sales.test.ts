import { describe, it, expect, vi, beforeEach } from "vitest";
import { NextRequest } from "next/server";

// Route-level company isolation for the sales-order / PO-acceptance flow: an id
// belonging to another company must answer 404 and must not reach any write.
// The prisma mock only "owns" rows whose companyId is the caller's ("A").

const OWN = "A";

const { db } = vi.hoisted(() => {
  const model = () => ({
    findFirst: vi.fn(async (): Promise<unknown> => null),
    findUnique: vi.fn(async (): Promise<unknown> => null),
    findMany: vi.fn(async (): Promise<unknown[]> => []),
    count: vi.fn(async (_args?: unknown): Promise<number> => 0),
    update: vi.fn(),
    updateMany: vi.fn(),
    create: vi.fn(),
    createMany: vi.fn(),
    delete: vi.fn(),
    deleteMany: vi.fn(),
  });
  const db = {
    salesOrder: model(),
    salesOrderItem: model(),
    inventoryStock: model(),
    stockReservation: model(),
    customerMaster: model(),
    quotation: model(),
    quotationItem: model(),
    tender: model(),
    invoice: model(),
    pOAcceptance: model(),
    clientPurchaseOrder: model(),
    $transaction: vi.fn(),
    $queryRaw: vi.fn(),
  };
  return { db };
});

vi.mock("@/lib/prisma", () => ({ prisma: db }));
vi.mock("@/lib/rbac", () => ({
  NO_COMPANY: "__no_company__",
  companyFilter: (c: string | null) => ({ companyId: c || "__no_company__" }),
  checkAccess: vi.fn(async () => ({
    authorized: true,
    companyId: OWN,
    session: { user: { id: "u1", role: "ADMIN", companyId: OWN } },
  })),
}));
vi.mock("@/lib/audit", () => ({ createAuditLog: vi.fn(async () => undefined) }));
vi.mock("@/lib/alerts", () => ({ createAlert: vi.fn(async () => undefined) }));
vi.mock("@/lib/document-numbering", () => ({ generateDocumentNumber: vi.fn(async () => "SO/26-27/00001") }));
vi.mock("@/lib/validators/business-rules", () => ({
  validateTraceability: vi.fn(async () => ({ isValid: true, errors: [] })),
  validateFIFOReservation: vi.fn(async () => ({ warnings: [] })),
}));

import { POST as reservePost, DELETE as reserveDelete } from "@/app/api/sales-orders/[id]/reserve/route";
import { POST as soPost } from "@/app/api/sales-orders/route";
import { POST as finalizePost } from "@/app/api/po-acceptance/[id]/finalize/route";
import { createAlert } from "@/lib/alerts";

const req = (body: unknown, method = "POST") =>
  new NextRequest("http://localhost/api/x", { method, body: JSON.stringify(body) });
const params = (id: string) => ({ params: Promise.resolve({ id }) });

/** count() implementation that answers 1 only for ids in `owned` scoped to company A. */
const ownedCount = (owned: string[]) => async (args?: unknown) => {
  const where = (args as { where: { id: string; companyId?: string } }).where;
  return owned.includes(where.id) && (where.companyId === undefined || where.companyId === OWN) ? 1 : 0;
};

function writeMocks() {
  return Object.values(db).flatMap((m) =>
    typeof m === "function" ? [m] : [m.update, m.updateMany, m.create, m.createMany, m.delete, m.deleteMany]
  );
}

beforeEach(() => {
  vi.clearAllMocks();
});

describe("company isolation: stock reservation", () => {
  it("POST: another company's stock is 404 and nothing is reserved or deducted", async () => {
    db.salesOrder.findFirst.mockResolvedValueOnce({ poAcceptanceStatus: "ACCEPTED" });
    db.salesOrderItem.count.mockImplementation(ownedCount(["item-1"]));
    db.inventoryStock.count.mockImplementation(ownedCount([])); // the stock id is company B's

    const res = await reservePost(
      req({ soItemId: "item-1", inventoryStockId: "stock-of-B", reservedQtyMtr: "5" }),
      params("so-1")
    );

    expect(res.status).toBe(404);
    expect(db.salesOrder.findFirst).toHaveBeenCalledWith(
      expect.objectContaining({ where: { id: "so-1", companyId: OWN } })
    );
    expect(db.inventoryStock.count).toHaveBeenCalledWith({ where: { id: "stock-of-B", companyId: OWN } });
    for (const w of writeMocks()) expect(w).not.toHaveBeenCalled();
  });

  it("POST: an SO line from another order is 404", async () => {
    db.salesOrder.findFirst.mockResolvedValueOnce({ poAcceptanceStatus: "ACCEPTED" });
    db.salesOrderItem.count.mockImplementation(ownedCount([]));
    db.inventoryStock.count.mockImplementation(ownedCount(["stock-1"]));

    const res = await reservePost(
      req({ soItemId: "item-of-other-so", inventoryStockId: "stock-1", reservedQtyMtr: "5" }),
      params("so-1")
    );

    expect(res.status).toBe(404);
    expect(db.salesOrderItem.count).toHaveBeenCalledWith({ where: { id: "item-of-other-so", salesOrderId: "so-1" } });
    for (const w of writeMocks()) expect(w).not.toHaveBeenCalled();
  });

  it("DELETE: another company's sales order is 404 and no reservation is released", async () => {
    db.salesOrder.count.mockImplementation(ownedCount([]));

    const res = await reserveDelete(req({ reservationId: "res-of-B" }, "DELETE"), params("so-of-B"));

    expect(res.status).toBe(404);
    expect(db.salesOrder.count).toHaveBeenCalledWith({ where: { id: "so-of-B", companyId: OWN } });
    for (const w of writeMocks()) expect(w).not.toHaveBeenCalled();
  });
});

describe("company isolation: sales order create", () => {
  const body = (quotationId: string) => ({
    customerId: "cust-1",
    quotationId,
    items: [{ quantity: "1", unitRate: "10" }],
  });

  it("another company's quotation is 404 and is not marked WON", async () => {
    db.customerMaster.count.mockImplementation(ownedCount(["cust-1"]));
    db.quotation.count.mockImplementation(ownedCount([]));

    const res = await soPost(req(body("quote-of-B")));

    expect(res.status).toBe(404);
    expect(await res.json()).toEqual({ error: "Quotation not found" });
    expect(db.quotation.count).toHaveBeenCalledWith({ where: { id: "quote-of-B", companyId: OWN } });
    for (const w of writeMocks()) expect(w).not.toHaveBeenCalled();
  });

  it("another company's customer is 404", async () => {
    db.customerMaster.count.mockImplementation(ownedCount([]));
    db.quotation.count.mockImplementation(ownedCount(["quote-1"]));

    const res = await soPost(req(body("quote-1")));

    expect(res.status).toBe(404);
    expect(await res.json()).toEqual({ error: "Customer not found" });
    for (const w of writeMocks()) expect(w).not.toHaveBeenCalled();
  });
});

describe("company isolation: PO acceptance finalize", () => {
  it("another company's acceptance is 404: not issued, CPO not advanced, no alerts", async () => {
    db.pOAcceptance.count.mockImplementation(ownedCount([]));

    const res = await finalizePost(req({}), params("poa-of-B"));

    expect(res.status).toBe(404);
    expect(db.pOAcceptance.count).toHaveBeenCalledWith({ where: { id: "poa-of-B", companyId: OWN } });
    for (const w of writeMocks()) expect(w).not.toHaveBeenCalled();
    expect(createAlert).not.toHaveBeenCalled();
  });
});
