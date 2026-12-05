import { describe, it, expect, vi } from "vitest";

vi.mock("next-auth", () => ({ getServerSession: vi.fn() }));
vi.mock("@/lib/auth", () => ({ authOptions: {} }));
vi.mock("@/lib/sandbox/context", () => ({ currentSandbox: () => false }));

import { ownedWhere, ownedRelation, notFound, firstForeignRef } from "./owned";
import { NO_COMPANY } from "@/lib/rbac";

describe("ownedWhere / ownedRelation", () => {
  it("scopes to the company", () => {
    expect(ownedWhere("r1", "c1")).toEqual({ id: "r1", companyId: "c1" });
    expect(ownedRelation("c1")).toEqual({ companyId: "c1" });
  });
  it("fails closed without a company", () => {
    expect(ownedWhere("r1", null)).toEqual({ id: "r1", companyId: NO_COMPANY });
    expect(ownedRelation(undefined)).toEqual({ companyId: NO_COMPANY });
  });
});

describe("notFound", () => {
  it("answers 404 so other companies' ids are not confirmed", async () => {
    const res = notFound("Invoice");
    expect(res.status).toBe(404);
    expect(await res.json()).toEqual({ error: "Invoice not found" });
  });
});

describe("firstForeignRef", () => {
  it("skips empty ids and returns the first label that is not owned", async () => {
    const owned = new Set(["cust-a"]);
    const count = vi.fn(async (w: { id: string; companyId: string }) => (owned.has(w.id) && w.companyId === "A" ? 1 : 0));
    expect(await firstForeignRef("A", [["Customer", "cust-a", count], ["Vendor", "", count], ["Quotation", null, count]])).toBeNull();
    expect(await firstForeignRef("A", [["Customer", "cust-a", count], ["Quotation", "q-b", count]])).toBe("Quotation");
    expect(count).toHaveBeenCalledTimes(3);
  });
});
