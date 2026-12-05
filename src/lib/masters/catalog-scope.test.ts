import { describe, it, expect, vi, beforeEach } from "vitest";

const { db } = vi.hoisted(() => ({ db: { companyMaster: { findFirst: vi.fn(), findMany: vi.fn() } } }));
vi.mock("@/lib/prisma", () => ({ prisma: db }));

import { catalogScope, inCatalog, catalogRow, usageScope } from "./catalog-scope";

beforeEach(() => vi.clearAllMocks());

describe("catalogScope", () => {
  it("leaves NPipe's reads exactly as they were while no company has its own catalog", async () => {
    db.companyMaster.findFirst.mockResolvedValue({ ownCatalog: false });
    db.companyMaster.findMany.mockResolvedValue([]);
    const scope = await catalogScope("npipe");
    expect(scope.where).toEqual({});
    expect(inCatalog(scope, { category: "PIPES" })).toEqual({ category: "PIPES" });
    expect(inCatalog(scope)).toEqual({});
    expect(scope.cacheKey).toBeNull();
    expect(usageScope(scope, "quotation")).toEqual({});
  });

  it("hides other companies' own catalogs from the shared one", async () => {
    db.companyMaster.findFirst.mockResolvedValue({ ownCatalog: false });
    db.companyMaster.findMany.mockResolvedValue([{ id: "acme" }]);
    const scope = await catalogScope("npipe");
    expect(inCatalog(scope, { label: "6 MTR" })).toEqual({
      AND: [{ OR: [{ companyId: null }, { companyId: { notIn: ["acme"] } }] }, { label: "6 MTR" }],
    });
  });

  it("limits a company with its own catalog to its own rows and its own usage", async () => {
    db.companyMaster.findFirst.mockResolvedValue({ ownCatalog: true });
    const scope = await catalogScope("acme");
    expect(scope.own).toBe(true);
    expect(catalogRow(scope, "x1")).toEqual({ AND: [{ companyId: "acme" }, { id: "x1" }] });
    expect(scope.cacheKey).toBe("acme");
    expect(usageScope(scope, "quotation")).toEqual({ quotation: { companyId: "acme" } });
    expect(db.companyMaster.findMany).not.toHaveBeenCalled();
  });
});
