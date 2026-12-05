import { describe, it, expect, vi, beforeEach } from "vitest";
import { NextRequest } from "next/server";

const { db, access } = vi.hoisted(() => ({
  db: {
    companyMaster: { findFirst: vi.fn(), findMany: vi.fn() },
    uomMaster: { count: vi.fn(), create: vi.fn(), findMany: vi.fn() },
    productSpecMaster: { count: vi.fn(), update: vi.fn(), findFirst: vi.fn() },
    dimensionalStandardMaster: { count: vi.fn() },
  },
  access: vi.fn(),
}));
vi.mock("@/lib/prisma", () => ({ prisma: db }));
vi.mock("@/lib/rbac", () => ({ checkAccess: () => access() }));
vi.mock("@/lib/audit", () => ({ createAuditLog: vi.fn(async () => undefined) }));
vi.mock("@/lib/cache/master-cache", () => ({ invalidateMasters: vi.fn(), cachedMasterRead: ({ read }: { read: () => unknown }) => read() }));

import { POST as createUnit, GET as listUnits } from "@/app/api/masters/units/route";
import { PATCH as patchProduct } from "@/app/api/masters/products/[id]/route";

const asCompany = (companyId: string, ownCatalog: boolean, others: string[] = []) => {
  access.mockResolvedValue({ authorized: true, session: { user: { id: "u1" } }, companyId });
  db.companyMaster.findFirst.mockResolvedValue({ ownCatalog });
  db.companyMaster.findMany.mockResolvedValue(others.map((id) => ({ id })));
};
const json = (body: unknown) => new NextRequest("http://x", { method: "POST", body: JSON.stringify(body) });

beforeEach(() => vi.clearAllMocks());

describe("units (shared catalog behaviour unchanged)", () => {
  it("NPipe still cannot add a unit code the shared catalog has", async () => {
    asCompany("npipe", false);
    db.uomMaster.count.mockResolvedValue(1);
    const res = await createUnit(json({ code: "NOS", name: "Numbers" }));
    expect(res.status).toBe(400);
    expect(db.uomMaster.create).not.toHaveBeenCalled();
    expect(db.uomMaster.count).toHaveBeenCalledWith({ where: { code: "NOS" } });
  });

  it("NPipe's new units stay in the shared catalog (no companyId)", async () => {
    asCompany("npipe", false);
    db.uomMaster.count.mockResolvedValue(0);
    db.uomMaster.create.mockResolvedValue({ id: "u" });
    await createUnit(json({ code: "KGS", name: "Kilograms" }));
    expect(db.uomMaster.create.mock.calls[0][0].data.companyId).toBeNull();
  });

  it("NPipe's unit list query is the original one", async () => {
    asCompany("npipe", false);
    db.uomMaster.findMany.mockResolvedValue([]);
    await listUnits();
    expect(db.uomMaster.findMany).toHaveBeenCalledWith({ where: { isActive: true }, orderBy: { name: "asc" } });
  });

  it("a company with its own catalog may reuse a code NPipe has, in its own list", async () => {
    asCompany("acme", true);
    db.uomMaster.count.mockResolvedValue(0);
    db.uomMaster.create.mockResolvedValue({ id: "u" });
    await createUnit(json({ code: "NOS", name: "Numbers" }));
    expect(db.uomMaster.count).toHaveBeenCalledWith({ where: { AND: [{ companyId: "acme" }, { code: "NOS" }] } });
    expect(db.uomMaster.create.mock.calls[0][0].data.companyId).toBe("acme");
  });
});

describe("products (isolation)", () => {
  it("a company cannot edit a product outside its catalog", async () => {
    asCompany("acme", true);
    db.productSpecMaster.count.mockResolvedValue(0);
    const res = await patchProduct(json({ product: "X" }), { params: Promise.resolve({ id: "npipe-product" }) });
    expect(res.status).toBe(404);
    expect(db.productSpecMaster.update).not.toHaveBeenCalled();
  });

  it("a company cannot link a product to another catalog's dimensional standard", async () => {
    asCompany("acme", true);
    db.productSpecMaster.count.mockResolvedValue(1);
    db.dimensionalStandardMaster.count.mockResolvedValue(0);
    const res = await patchProduct(json({ dimensionalStandardId: "npipe-std" }), { params: Promise.resolve({ id: "p1" }) });
    expect(res.status).toBe(404);
    expect(db.productSpecMaster.update).not.toHaveBeenCalled();
  });
});
