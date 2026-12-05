import { describe, it, expect, vi, beforeEach } from "vitest";
import { NextRequest } from "next/server";
import * as XLSX from "xlsx";

const { db, access, scope } = vi.hoisted(() => ({
  db: {
    lengthMaster: { findMany: vi.fn(), createMany: vi.fn() },
    $transaction: vi.fn(),
  },
  access: vi.fn(),
  scope: vi.fn(),
}));
vi.mock("@/lib/prisma", () => ({ prisma: db }));
vi.mock("@/lib/rbac", () => ({ checkAccess: () => access() }));
vi.mock("@/lib/audit", () => ({ createAuditLog: vi.fn(async () => undefined) }));
vi.mock("@/lib/cache/master-cache", () => ({ invalidateMasters: vi.fn() }));
vi.mock("@/lib/masters/catalog-scope", async (orig) => ({ ...(await orig<object>()), catalogScope: () => scope() }));

import { POST } from "@/app/api/masters/catalog-import/[kind]/route";

function upload(rows: unknown[][]) {
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(rows), "S");
  const buf = XLSX.write(wb, { type: "buffer", bookType: "xlsx" }) as Buffer;
  const form = new FormData();
  form.append("file", new File([new Uint8Array(buf)], "lengths.xlsx"));
  return new NextRequest("http://x/api/masters/catalog-import/lengths", { method: "POST", body: form });
}
const params = { params: Promise.resolve({ kind: "lengths" }) };

beforeEach(() => {
  vi.clearAllMocks();
  access.mockResolvedValue({ authorized: true, session: { user: { id: "u1" } }, companyId: "acme" });
  db.$transaction.mockImplementation(async (fn: (tx: typeof db) => unknown) => fn(db));
});

describe("catalog import", () => {
  it("refuses the shared catalog (NPipe): nothing read or written", async () => {
    scope.mockResolvedValue({ own: false, companyId: "npipe", where: {}, cacheKey: null });
    const res = await POST(upload([["Length"], ["6 MTR"]]), params);
    expect(res.status).toBe(403);
    expect(db.lengthMaster.createMany).not.toHaveBeenCalled();
  });

  it("adds new rows to the company's own catalog and skips ones it already has", async () => {
    scope.mockResolvedValue({ own: true, companyId: "acme", where: { companyId: "acme" }, cacheKey: "acme" });
    db.lengthMaster.findMany.mockResolvedValue([{ label: "6 MTR" }]);
    db.lengthMaster.createMany.mockResolvedValue({ count: 2 });
    const res = await POST(upload([["Length"], ["6 mtr"], ["12 MTR"], ["SRL"], ["12 MTR"]]), params);
    expect(await res.json()).toEqual({ created: 2, skipped: 2 });
    expect(db.lengthMaster.findMany).toHaveBeenCalledWith({ where: { companyId: "acme" }, select: { label: true } });
    expect(db.lengthMaster.createMany).toHaveBeenCalledWith({
      data: [
        { companyId: "acme", label: "12 MTR" },
        { companyId: "acme", label: "SRL" },
      ],
    });
  });

  it("saves nothing when any row is invalid", async () => {
    scope.mockResolvedValue({ own: true, companyId: "acme", where: { companyId: "acme" }, cacheKey: "acme" });
    const res = await POST(upload([["Wrong header"], ["6 MTR"]]), params);
    expect(res.status).toBe(400);
    expect(db.lengthMaster.createMany).not.toHaveBeenCalled();
  });
});
