import { describe, it, expect } from "vitest";
import {
  slugify,
  isValidSlug,
  uniqueSlug,
  normalizeDomain,
  isValidDomain,
  isPrimaryHost,
  primaryHostsFromEnv,
  companyLinkAllows,
} from "./login-link";

describe("slugs", () => {
  it("turns a company name into a link", () => {
    expect(slugify("Acme Tubes Pvt. Ltd.")).toBe("acme-tubes-pvt-ltd");
    expect(slugify("  Shree Gaṇesh & Co  ")).toBe("shree-ganesh-co");
  });

  it("rejects reserved, too short and malformed slugs", () => {
    for (const bad of ["api", "login", "superadmin", "ab", "-acme", "acme-", "Acme", "ac--me", "a b c"]) {
      expect(isValidSlug(bad)).toBe(false);
    }
    expect(isValidSlug("acme-tubes")).toBe(true);
  });

  it("finds the next free slug", async () => {
    const used = new Set(["acme-tubes", "acme-tubes-2"]);
    expect(await uniqueSlug("Acme Tubes", async (s) => used.has(s))).toBe("acme-tubes-3");
  });

  it("still produces a valid slug for names with no latin letters", async () => {
    const s = await uniqueSlug("भारत", async () => false);
    expect(isValidSlug(s)).toBe(true);
  });
});

describe("custom domains", () => {
  it("normalises what the operator pastes", () => {
    expect(normalizeDomain(" https://ERP.Acme.com/login ")).toBe("erp.acme.com");
    expect(normalizeDomain("")).toBeNull();
  });

  it("accepts real hostnames only", () => {
    expect(isValidDomain("erp.acme.com")).toBe(true);
    expect(isValidDomain("localhost")).toBe(false);
    expect(isValidDomain("acme")).toBe(false);
    expect(isValidDomain("bad_domain.com")).toBe(false);
  });

  it("treats the app's own hosts as primary and anything else as a company domain", () => {
    const primary = primaryHostsFromEnv({ NEXTAUTH_URL: "https://erp.example.in", PRIMARY_HOSTS: "www.example.in" });
    expect(isPrimaryHost("erp.example.in", primary)).toBe(true);
    expect(isPrimaryHost("www.example.in:443", primary)).toBe(true);
    expect(isPrimaryHost("localhost:3456", primary)).toBe(true);
    expect(isPrimaryHost("my-app.vercel.app", primary)).toBe(true);
    expect(isPrimaryHost("erp.acme.com", primary)).toBe(false);
  });
});

describe("companyLinkAllows", () => {
  it("admits only the link company's own users", () => {
    expect(companyLinkAllows({ role: "SALES", companyId: "acme" }, "acme")).toBe(true);
    expect(companyLinkAllows({ role: "ADMIN", companyId: "npipe" }, "acme")).toBe(false);
    expect(companyLinkAllows({ role: "SALES", companyId: null }, "acme")).toBe(false);
  });

  it("never admits the platform operator on a company page, or anyone on an unknown link", () => {
    expect(companyLinkAllows({ role: "SUPER_ADMIN", companyId: "acme" }, "acme")).toBe(false);
    expect(companyLinkAllows({ role: "SALES", companyId: "acme" }, null)).toBe(false);
  });
});
