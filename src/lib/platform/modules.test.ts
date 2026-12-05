import { describe, it, expect, vi } from "vitest";
vi.mock("next-auth", () => ({ getServerSession: vi.fn() }));
vi.mock("@/lib/auth", () => ({ authOptions: {} }));
vi.mock("@/lib/sandbox/context", () => ({ currentSandbox: () => false }));
import {
  companyBlockReason,
  isModuleEnabled,
  parseEnabledModules,
  serializeEnabledModules,
  trialEndFrom,
  COMPANY_BLOCK_ERROR,
  COMPANY_BLOCK_MESSAGE,
} from "./modules";
import { brandCssVars, relativeLuminance } from "./brand";

describe("companyBlockReason", () => {
  const now = new Date("2026-12-05T10:00:00Z");

  it("never blocks an ACTIVE company (NPipe and every pre-plan company)", () => {
    expect(companyBlockReason({ status: "ACTIVE", trialEndsAt: null }, now)).toBeNull();
    expect(companyBlockReason({ status: "ACTIVE", trialEndsAt: new Date("2020-01-01") }, now)).toBeNull();
  });

  it("blocks a suspended company", () => {
    expect(companyBlockReason({ status: "SUSPENDED", trialEndsAt: null }, now)).toBe("SUSPENDED");
  });

  it("blocks a trial only once its end has passed", () => {
    expect(companyBlockReason({ status: "TRIAL", trialEndsAt: "2026-12-06T00:00:00Z" }, now)).toBeNull();
    expect(companyBlockReason({ status: "TRIAL", trialEndsAt: "2026-12-05T09:59:59Z" }, now)).toBe("TRIAL_EXPIRED");
  });

  it("does not block a user with no company", () => {
    expect(companyBlockReason(null, now)).toBeNull();
  });

  it("has a human message for every block code", () => {
    for (const code of Object.values(COMPANY_BLOCK_ERROR)) expect(COMPANY_BLOCK_MESSAGE[code]).toBeTruthy();
  });
});

describe("module plan", () => {
  it("treats a missing or broken list as every module", () => {
    expect(parseEnabledModules(null)).toBeNull();
    expect(parseEnabledModules("")).toBeNull();
    expect(parseEnabledModules("not json")).toBeNull();
    expect(isModuleEnabled(null, "purchase")).toBe(true);
  });

  it("drops unknown keys and keeps a stable order", () => {
    expect(parseEnabledModules('["purchase","bogus","quotation"]')).toEqual(["purchase", "quotation"]);
    expect(serializeEnabledModules(["purchase", "quotation"])).toBe('["quotation","purchase"]');
  });

  it("refuses a sellable module outside the plan but never masters/admin/alerts", () => {
    const plan = ["quotation"];
    expect(isModuleEnabled(plan, "quotation")).toBe(true);
    expect(isModuleEnabled(plan, "purchase")).toBe(false);
    expect(isModuleEnabled(plan, "masters")).toBe(true);
    expect(isModuleEnabled(plan, "admin")).toBe(true);
  });

  it("gives a one-month trial", () => {
    expect(trialEndFrom(new Date(2026, 11, 5)).getMonth()).toBe(0);
  });
});

describe("brandCssVars", () => {
  it("ignores anything that is not #rrggbb", () => {
    expect(brandCssVars(null)).toBeNull();
    expect(brandCssVars("red")).toBeNull();
    expect(brandCssVars("#fff")).toBeNull();
  });

  it("uses dark text on light colours and light text on dark ones", () => {
    expect(relativeLuminance("#ffffff")).toBeCloseTo(1);
    expect(brandCssVars("#f5d90a")?.["--primary-foreground"]).toBe("#111111");
    expect(brandCssVars("#1d4ed8")?.["--primary-foreground"]).toBe("#fafafa");
  });
});

describe("companyFilter", async () => {
  const { companyFilter, NO_COMPANY } = await import("@/lib/rbac");

  it("scopes to the company when there is one", () => {
    expect(companyFilter("c1")).toEqual({ companyId: "c1" });
  });

  it("fails closed without a company instead of returning no filter", () => {
    expect(companyFilter(null)).toEqual({ companyId: NO_COMPANY });
    expect(companyFilter(undefined)).toEqual({ companyId: NO_COMPANY });
    expect(companyFilter("")).toEqual({ companyId: NO_COMPANY });
  });
});
