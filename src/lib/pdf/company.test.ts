import { describe, it, expect, vi, beforeEach } from "vitest";

const readStoredFile = vi.fn();
vi.mock("@/lib/prisma", () => ({ prisma: { companyMaster: { findFirst: vi.fn() } } }));
vi.mock("@/lib/storage/files", async (orig) => ({ ...(await orig<object>()), readStoredFile: (id: string) => readStoredFile(id) }));

import { resolveImage, companyAddressLine, companyContactLine, escapeHtml } from "./company";

describe("resolveImage", () => {
  beforeEach(() => readStoredFile.mockReset());

  it("embeds an uploaded logo of the same company as a data URI", async () => {
    readStoredFile.mockResolvedValue({ mimeType: "image/png", companyId: "c1", data: Buffer.from("png") });
    expect(await resolveImage("/api/files/abc", "c1", "https://x")).toBe(`data:image/png;base64,${Buffer.from("png").toString("base64")}`);
  });

  it("never prints another company's stored file", async () => {
    readStoredFile.mockResolvedValue({ mimeType: "image/png", companyId: "c2", data: Buffer.from("png") });
    expect(await resolveImage("/api/files/abc", "c1", "https://x")).toBeNull();
  });

  it("refuses a stored file that is not an image", async () => {
    readStoredFile.mockResolvedValue({ mimeType: "application/pdf", companyId: "c1", data: Buffer.from("%PDF") });
    expect(await resolveImage("/api/files/abc", "c1", "https://x")).toBeNull();
  });

  it("makes other site paths absolute and passes full URLs through", async () => {
    expect(await resolveImage("/ISO.png", "c1", "https://x")).toBe("https://x/ISO.png");
    expect(await resolveImage("https://cdn/logo.png", "c1", "https://x")).toBe("https://cdn/logo.png");
    expect(await resolveImage(null, "c1", "https://x")).toBeNull();
  });
});

describe("letterhead lines", () => {
  it("skips blank parts", () => {
    expect(companyAddressLine({ regAddressLine1: "Plot 4", regCity: "Pune", regPincode: "411001", regState: "MH" })).toBe("Plot 4, Pune - 411001, MH");
    expect(companyContactLine({ email: "a@b.in" })).toBe("a@b.in");
    expect(escapeHtml("<A & B>")).toBe("&lt;A &amp; B&gt;");
  });
});
