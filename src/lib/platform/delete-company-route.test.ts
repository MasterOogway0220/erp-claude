import { describe, it, expect, vi, beforeEach } from "vitest";
import { NextRequest } from "next/server";

const { db, guard } = vi.hoisted(() => ({
  db: { companyMaster: { findFirst: vi.fn(), update: vi.fn() } },
  guard: vi.fn(),
}));
vi.mock("@/lib/prisma", () => ({ prisma: db }));
vi.mock("@/lib/platform/guard", () => ({ requireSuperAdmin: () => guard() }));
vi.mock("@/lib/audit", () => ({ createAuditLog: vi.fn(async () => undefined) }));
vi.mock("@/lib/platform/stats", () => ({}));

import { DELETE } from "@/app/api/superadmin/companies/[id]/route";

const del = (body: unknown) =>
  DELETE(new NextRequest("http://x", { method: "DELETE", body: JSON.stringify(body) }), { params: Promise.resolve({ id: "c1" }) });

beforeEach(() => {
  vi.clearAllMocks();
  guard.mockResolvedValue({ ok: true, session: { user: { id: "op" } } });
  db.companyMaster.findFirst.mockResolvedValue({ id: "c1", companyName: "Acme Tubes", status: "ACTIVE" });
});

describe("DELETE /api/superadmin/companies/[id]", () => {
  it("refuses anyone but the super admin", async () => {
    guard.mockResolvedValue({ ok: false, response: new Response(null, { status: 403 }) });
    expect((await del({ confirmName: "Acme Tubes" })).status).toBe(403);
    expect(db.companyMaster.update).not.toHaveBeenCalled();
  });

  it("refuses without the exact company name", async () => {
    expect((await del({ confirmName: "acme" })).status).toBe(400);
    expect(db.companyMaster.update).not.toHaveBeenCalled();
  });

  it("soft-deletes and suspends, keeping the data", async () => {
    expect((await del({ confirmName: "Acme Tubes" })).status).toBe(200);
    const data = db.companyMaster.update.mock.calls[0][0].data;
    expect(data.status).toBe("SUSPENDED");
    expect(data.deletedAt).toBeInstanceOf(Date);
  });
});
