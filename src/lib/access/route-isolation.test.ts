import { describe, it, expect, vi, beforeEach } from "vitest";
import { NextRequest } from "next/server";

// Route-level company isolation: a record id belonging to another company must
// answer 404 and must not reach any write. The prisma mock only "owns" rows
// whose companyId matches the caller's company ("A"); anything else is foreign.

const OWN = "A";

const { db } = vi.hoisted(() => {
  const model = () => ({
    findFirst: vi.fn(async () => null),
    findUnique: vi.fn(async () => null),
    count: vi.fn(async () => 0),
    update: vi.fn(),
    updateMany: vi.fn(),
    create: vi.fn(),
    createMany: vi.fn(),
    delete: vi.fn(),
    deleteMany: vi.fn(),
  });
  return {
    db: {
      vendorMaster: model(),
      customerMaster: model(),
      customerTag: model(),
      customerDispatchAddress: model(),
      tag: model(),
      purchaseOrder: model(),
      purchaseRequisition: model(),
      salesOrder: model(),
    },
  };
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
vi.mock("@/lib/cache/master-cache", () => ({ invalidateMasters: vi.fn() }));
vi.mock("@/lib/document-numbering", () => ({ generateDocumentNumber: vi.fn(async () => "PO/26-27/00001") }));

import { PATCH as vendorPatch } from "@/app/api/masters/vendors/[id]/route";
import { PATCH as customerPatch } from "@/app/api/masters/customers/[id]/route";
import { POST as poPost } from "@/app/api/purchase/orders/route";

const req = (body: unknown) =>
  new NextRequest("http://localhost/api/x", { method: "POST", body: JSON.stringify(body) });
const params = (id: string) => ({ params: Promise.resolve({ id }) });

function writeMocks() {
  return Object.values(db).flatMap((m) => [m.update, m.updateMany, m.create, m.createMany, m.delete, m.deleteMany]);
}

beforeEach(() => {
  vi.clearAllMocks();
});

describe("company isolation on by-id routes", () => {
  it("vendors PATCH: another company's vendor is 404 and its bank details are not written", async () => {
    const res = await vendorPatch(
      req({ name: "X", bankAccountNo: "999", bankIfsc: "EVIL0001", gstNo: "27AAAAA0000A1Z5" }),
      params("vendor-of-B")
    );
    expect(res.status).toBe(404);
    expect(db.vendorMaster.findFirst).toHaveBeenCalledWith(
      expect.objectContaining({ where: { id: "vendor-of-B", companyId: OWN } })
    );
    for (const w of writeMocks()) expect(w).not.toHaveBeenCalled();
  });

  it("customers PATCH: another company's customer is 404 and its tags/addresses are not deleted", async () => {
    const res = await customerPatch(
      req({ name: "X", tagIds: ["t1"], dispatchAddresses: [] }),
      params("customer-of-B")
    );
    expect(res.status).toBe(404);
    expect(db.customerTag.deleteMany).not.toHaveBeenCalled();
    expect(db.customerDispatchAddress.deleteMany).not.toHaveBeenCalled();
    for (const w of writeMocks()) expect(w).not.toHaveBeenCalled();
  });

  it("customers PATCH: own customer with another company's tag is 404 before any write", async () => {
    db.customerMaster.findFirst.mockResolvedValueOnce({ companyType: "BUYER" } as never);
    db.tag.count.mockResolvedValueOnce(0);
    const res = await customerPatch(req({ tagIds: ["tag-of-B"] }), params("customer-of-A"));
    expect(res.status).toBe(404);
    for (const w of writeMocks()) expect(w).not.toHaveBeenCalled();
  });

  it("purchase orders POST: another company's vendor is 404 and no PO is created", async () => {
    const res = await poPost(
      req({ vendorId: "vendor-of-B", items: [{ quantity: "1", unitRate: "1", amount: "1" }] })
    );
    expect(res.status).toBe(404);
    expect(db.vendorMaster.findFirst).toHaveBeenCalledWith(
      expect.objectContaining({ where: { id: "vendor-of-B", companyId: OWN } })
    );
    for (const w of writeMocks()) expect(w).not.toHaveBeenCalled();
  });

  it("purchase orders POST: own vendor but another company's PR is 404 and the PR is not flipped", async () => {
    db.vendorMaster.findFirst.mockResolvedValueOnce({ approvedStatus: true, name: "V" } as never);
    db.purchaseRequisition.count.mockResolvedValueOnce(0);
    const res = await poPost(
      req({ vendorId: "vendor-of-A", prId: "pr-of-B", items: [{ quantity: "1", unitRate: "1", amount: "1" }] })
    );
    expect(res.status).toBe(404);
    expect(await res.json()).toEqual({ error: "Purchase requisition not found" });
    for (const w of writeMocks()) expect(w).not.toHaveBeenCalled();
  });
});
