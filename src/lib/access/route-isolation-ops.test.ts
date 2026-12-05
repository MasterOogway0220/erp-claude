import { describe, it, expect, vi, beforeEach } from "vitest";
import { NextRequest } from "next/server";

// Company isolation for the quality, warehouse, inventory and dispatch routes:
// an id belonging to another company must answer 404 and must not reach any
// write, PDF render or email. The prisma mock owns nothing unless a test says
// so, so every lookup is "another company's" by default.

const OWN = "A";

const { db, sendMail, renderToBuffer } = vi.hoisted(() => {
  const model = () => ({
    findFirst: vi.fn(async (): Promise<unknown> => null),
    findUnique: vi.fn(async (): Promise<unknown> => null),
    count: vi.fn(async () => 0),
    update: vi.fn(),
    updateMany: vi.fn(),
    create: vi.fn(),
    createMany: vi.fn(),
    delete: vi.fn(),
    deleteMany: vi.fn(),
  });
  const db = {
    dispatchNote: model(),
    clientPurchaseOrder: model(),
    pOAcceptance: model(),
    inventoryStock: model(),
    nCR: model(),
    mTCCertificate: model(),
    mTCCertificateItem: model(),
    mTCChemicalResult: model(),
    mTCMechanicalResult: model(),
    mTCImpactResult: model(),
    inspectionPrepItem: model(),
    heatEntry: model(),
    warehouseIntimation: model(),
    inspectionOffer: model(),
    inspectionOfferItem: model(),
    alert: model(),
    $transaction: vi.fn(),
  };
  return { db, sendMail: vi.fn(), renderToBuffer: vi.fn(async () => Buffer.from("pdf")) };
});

vi.mock("@/lib/prisma", () => ({ prisma: db }));
vi.mock("@/lib/rbac", () => ({
  NO_COMPANY: "__no_company__",
  QA_ROLES: ["ADMIN", "QC"],
  MANAGER_ROLES: ["ADMIN"],
  companyFilter: (c: string | null) => ({ companyId: c || "__no_company__" }),
  checkAccess: vi.fn(async () => ({
    authorized: true,
    companyId: OWN,
    session: { user: { id: "u1", role: "ADMIN", companyId: OWN } },
  })),
}));
vi.mock("@/lib/audit", () => ({ createAuditLog: vi.fn(async () => undefined) }));
vi.mock("@/lib/document-numbering", () => ({ generateDocumentNumber: vi.fn(async () => "X/26-27/00001") }));
vi.mock("@/lib/mailer", () => ({ mailer: () => ({ sendMail }), mailFrom: (n: string) => n }));
vi.mock("@react-pdf/renderer", async (orig) => ({ ...(await orig<object>()), renderToBuffer }));

import { POST as dossierEmail } from "@/app/api/dispatch/dispatch-notes/[id]/dossier/email/route";
import { PATCH as stockPatch } from "@/app/api/inventory/stock/[id]/route";
import { PATCH as mtcCertPatch } from "@/app/api/mtc/certificates/[id]/route";
import { POST as heatPost } from "@/app/api/quality/inspection-prep/[id]/items/[itemId]/heats/route";
import { POST as intimationOffer } from "@/app/api/warehouse/intimation/[id]/generate-inspection-offer/route";

const req = (body: unknown) =>
  new NextRequest("http://localhost/api/x", { method: "POST", body: JSON.stringify(body) });
const params = <T extends Record<string, string>>(p: T) => ({ params: Promise.resolve(p) });

function writeMocks() {
  return Object.values(db).flatMap((m) =>
    typeof m === "function" ? [m] : [m.update, m.updateMany, m.create, m.createMany, m.delete, m.deleteMany]
  );
}

beforeEach(() => {
  vi.clearAllMocks();
  process.env.SMTP_USER = "u";
  process.env.SMTP_PASS = "p";
});

describe("company isolation: quality, warehouse, inventory, dispatch", () => {
  it("dossier email POST: another company's dispatch note is 404 and nothing is rendered or emailed", async () => {
    const res = await dossierEmail(req({ to: "attacker@example.com" }), params({ id: "dn-of-B" }));
    expect(res.status).toBe(404);
    expect(db.dispatchNote.findFirst).toHaveBeenCalledWith(
      expect.objectContaining({ where: { id: "dn-of-B", companyId: OWN } })
    );
    expect(renderToBuffer).not.toHaveBeenCalled();
    expect(sendMail).not.toHaveBeenCalled();
  });

  it("inventory stock PATCH: another company's stock is 404 and its status is not changed", async () => {
    const res = await stockPatch(req({ status: "REJECTED" }), params({ id: "stock-of-B" }));
    expect(res.status).toBe(404);
    expect(db.inventoryStock.findFirst).toHaveBeenCalledWith(
      expect.objectContaining({ where: { id: "stock-of-B", companyId: OWN } })
    );
    for (const w of writeMocks()) expect(w).not.toHaveBeenCalled();
  });

  it("inventory stock PATCH (partial accept): another company's stock is 404 and is not split", async () => {
    const res = await stockPatch(
      req({ action: "PARTIAL_ACCEPT", acceptedQty: 5, rejectedQty: 5 }),
      params({ id: "stock-of-B" })
    );
    expect(res.status).toBe(404);
    for (const w of writeMocks()) expect(w).not.toHaveBeenCalled();
  });

  it("MTC certificate PATCH: own certificate but another company's chemical result is 404 before any write", async () => {
    db.mTCCertificate.findFirst.mockResolvedValueOnce({ id: "cert-A", status: "DRAFT", revision: 0 });
    db.mTCCertificateItem.count.mockResolvedValueOnce(1);
    db.mTCChemicalResult.count.mockResolvedValueOnce(0);
    const res = await mtcCertPatch(
      req({ items: [{ id: "item-A", chemicalResults: [{ id: "chem-of-B", heatResult: "0.99" }] }] }),
      params({ id: "cert-A" })
    );
    expect(res.status).toBe(404);
    expect(await res.json()).toEqual({ error: "Chemical result not found" });
    expect(db.mTCChemicalResult.count).toHaveBeenCalledWith({
      where: { id: { in: ["chem-of-B"] }, certificateItem: { certificateId: "cert-A" } },
    });
    for (const w of writeMocks()) expect(w).not.toHaveBeenCalled();
  });

  it("inspection prep heats POST: an item outside the caller's company is 404 and no heat is added", async () => {
    const res = await heatPost(req({ heatNo: "H1" }), params({ id: "prep-of-B", itemId: "item-of-B" }));
    expect(res.status).toBe(404);
    expect(db.inspectionPrepItem.findFirst).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: "item-of-B", inspectionPrepId: "prep-of-B", inspectionPrep: { companyId: OWN } },
      })
    );
    for (const w of writeMocks()) expect(w).not.toHaveBeenCalled();
  });

  it("intimation generate-offer POST: own intimation, addToExisting another company's offer is 404 and nothing is appended", async () => {
    db.warehouseIntimation.findFirst.mockResolvedValueOnce({
      id: "mpr-A",
      mprNo: "MPR/1",
      salesOrder: { id: "so-A", customerId: "c-A", customer: { name: "C" } },
      items: [{ id: "i1", product: "Pipe", details: [{ heatNo: "H1", lengthMtr: 6, remarks: null }] }],
    });
    const res = await intimationOffer(req({ addToExisting: "io-of-B" }), params({ id: "mpr-A" }));
    expect(res.status).toBe(404);
    expect(db.inspectionOffer.findFirst).toHaveBeenCalledWith(
      expect.objectContaining({ where: { id: "io-of-B", companyId: OWN } })
    );
    for (const w of writeMocks()) expect(w).not.toHaveBeenCalled();
  });
});
