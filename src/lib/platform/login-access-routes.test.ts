import { describe, it, expect, vi, beforeEach } from "vitest";
import { NextRequest } from "next/server";

const { db, readStoredFile, guard } = vi.hoisted(() => ({
  db: { companyMaster: { findFirst: vi.fn(), count: vi.fn(), update: vi.fn() } },
  readStoredFile: vi.fn(),
  guard: vi.fn(),
}));

vi.mock("@/lib/prisma", () => ({ prisma: db, realPrisma: db }));
vi.mock("@/lib/storage/files", () => ({
  fileIdFromPath: (p: string) => (p.startsWith("/api/files/") ? p.slice(11) : null),
  readStoredFile: (id: string) => readStoredFile(id),
}));
vi.mock("@/lib/platform/guard", () => ({ requireSuperAdmin: () => guard() }));
vi.mock("@/lib/audit", () => ({ createAuditLog: vi.fn(async () => undefined) }));

import { GET as logo } from "@/app/api/public/company-logo/[slug]/route";
import { PATCH as access } from "@/app/api/superadmin/companies/[id]/access/route";

const req = (url: string, body?: unknown) =>
  new NextRequest(url, body === undefined ? undefined : { method: "PATCH", body: JSON.stringify(body) });

beforeEach(() => {
  vi.clearAllMocks();
  guard.mockResolvedValue({ ok: true, session: { user: { id: "op" } } });
});

describe("public company logo", () => {
  it("serves the company's own image logo", async () => {
    db.companyMaster.findFirst.mockResolvedValue({ id: "acme", companyLogoUrl: "/api/files/f1" });
    readStoredFile.mockResolvedValue({ mimeType: "image/png", companyId: "acme", data: Buffer.from("png") });
    const res = await logo(req("http://x/api/public/company-logo/acme-tubes"), { params: Promise.resolve({ slug: "acme-tubes" }) });
    expect(res.status).toBe(200);
    expect(res.headers.get("Content-Type")).toBe("image/png");
  });

  it("never serves a file stored for another company", async () => {
    db.companyMaster.findFirst.mockResolvedValue({ id: "acme", companyLogoUrl: "/api/files/f1" });
    readStoredFile.mockResolvedValue({ mimeType: "image/png", companyId: "npipe", data: Buffer.from("png") });
    const res = await logo(req("http://x/api/public/company-logo/acme-tubes"), { params: Promise.resolve({ slug: "acme-tubes" }) });
    expect(res.status).toBe(404);
  });

  it("never serves a document even if it is set as the logo", async () => {
    db.companyMaster.findFirst.mockResolvedValue({ id: "acme", companyLogoUrl: "/api/files/f1" });
    readStoredFile.mockResolvedValue({ mimeType: "application/pdf", companyId: "acme", data: Buffer.from("%PDF") });
    const res = await logo(req("http://x/api/public/company-logo/acme-tubes"), { params: Promise.resolve({ slug: "acme-tubes" }) });
    expect(res.status).toBe(404);
  });

  it("404s an invalid or unknown slug without touching storage", async () => {
    db.companyMaster.findFirst.mockResolvedValue(null);
    expect((await logo(req("http://x/a"), { params: Promise.resolve({ slug: "API" }) })).status).toBe(404);
    expect((await logo(req("http://x/a"), { params: Promise.resolve({ slug: "nobody-here" }) })).status).toBe(404);
    expect(readStoredFile).not.toHaveBeenCalled();
  });
});

describe("PATCH login access", () => {
  const params = { params: Promise.resolve({ id: "acme" }) };

  it("is closed to everyone but the platform operator", async () => {
    guard.mockResolvedValue({ ok: false, response: new Response(null, { status: 403 }) });
    expect((await access(req("http://x", { loginSlug: "acme" }), params)).status).toBe(403);
    expect(db.companyMaster.update).not.toHaveBeenCalled();
  });

  it("rejects a reserved or malformed link and a bad domain", async () => {
    db.companyMaster.findFirst.mockResolvedValue({ id: "acme", companyName: "Acme", loginSlug: "acme", customDomain: null });
    expect((await access(req("http://x", { loginSlug: "superadmin" }), params)).status).toBe(400);
    expect((await access(req("http://x", { customDomain: "not a domain" }), params)).status).toBe(400);
    expect(db.companyMaster.update).not.toHaveBeenCalled();
  });

  it("removing the link also removes the domain", async () => {
    db.companyMaster.findFirst.mockResolvedValue({ id: "acme", companyName: "Acme", loginSlug: "acme", customDomain: "erp.acme.com" });
    const res = await access(req("http://x", { loginSlug: null }), params);
    expect(res.status).toBe(200);
    expect(db.companyMaster.update).toHaveBeenCalledWith({ where: { id: "acme" }, data: { loginSlug: null, customDomain: null } });
  });

  it("generates a free link from the company name", async () => {
    db.companyMaster.findFirst.mockResolvedValue({ id: "acme", companyName: "Acme Tubes", loginSlug: null, customDomain: null });
    db.companyMaster.count.mockResolvedValueOnce(1).mockResolvedValue(0);
    const res = await access(req("http://x", { loginSlug: "generate" }), params);
    expect(await res.json()).toEqual({ loginSlug: "acme-tubes-2", customDomain: null });
  });
});
