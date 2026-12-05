import { describe, it, expect, vi, beforeEach } from "vitest";

vi.mock("next-auth", () => ({ getServerSession: vi.fn() }));
vi.mock("@/lib/auth", () => ({ authOptions: {} }));
vi.mock("@/lib/sandbox/context", () => ({ currentSandbox: () => false }));

import { getServerSession } from "next-auth";
import { requireSuperAdmin } from "./guard";
import { createCompanySchema, updateCompanySchema, updatePlanSchema } from "./schemas";

const session = (user: Record<string, unknown>) => vi.mocked(getServerSession).mockResolvedValue({ user } as never);

describe("requireSuperAdmin", () => {
  beforeEach(() => vi.mocked(getServerSession).mockReset());

  it("401s without a session", async () => {
    vi.mocked(getServerSession).mockResolvedValue(null);
    const r = await requireSuperAdmin();
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.response.status).toBe(401);
  });

  it("403s a tenant ADMIN", async () => {
    session({ id: "u1", role: "ADMIN", companyId: "c1" });
    const r = await requireSuperAdmin();
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.response.status).toBe(403);
  });

  it("403s a sandbox session even with the SUPER_ADMIN role", async () => {
    session({ id: "u1", role: "SUPER_ADMIN", isSandbox: true });
    const r = await requireSuperAdmin();
    expect(r.ok).toBe(false);
  });

  it("lets the super admin through", async () => {
    session({ id: "u1", role: "SUPER_ADMIN", isSandbox: false });
    expect((await requireSuperAdmin()).ok).toBe(true);
  });
});

describe("createCompanySchema", () => {
  const valid = {
    company: { companyName: "Acme Tubes", gstNo: "27aaacn1234f1z5", email: "" },
    admin: { name: "Ravi Shah", email: "Ravi@Acme.in", password: "a-long-password!" },
    plan: { maxUsers: 5, modules: ["quotation", "sales"] },
  };

  it("normalises GST to upper case, blanks to null and admin email to lower case", () => {
    const r = createCompanySchema.parse(valid);
    expect(r.company.gstNo).toBe("27AAACN1234F1Z5");
    expect(r.company.email).toBeNull();
    expect(r.admin.email).toBe("ravi@acme.in");
  });

  it("rejects a malformed GSTIN", () => {
    const r = createCompanySchema.safeParse({ ...valid, company: { ...valid.company, gstNo: "12345" } });
    expect(r.success).toBe(false);
  });

  it("rejects a short admin password", () => {
    const r = createCompanySchema.safeParse({ ...valid, admin: { ...valid.admin, password: "short" } });
    expect(r.success).toBe(false);
  });

  it("does not accept fields outside the contract", () => {
    const r = createCompanySchema.parse({ ...valid, company: { ...valid.company, deletedAt: "2020-01-01" } });
    expect(r.company).not.toHaveProperty("deletedAt");
  });
});

describe("updateCompanySchema", () => {
  it("accepts a single field", () => {
    expect(updateCompanySchema.safeParse({ regCity: "Pune" }).success).toBe(true);
  });

  it("still validates the name when it is sent", () => {
    expect(updateCompanySchema.safeParse({ companyName: "" }).success).toBe(false);
  });
});

describe("plan schemas", () => {
  const base = {
    company: { companyName: "Acme Tubes" },
    admin: { name: "Ravi Shah", email: "ravi@acme.in", password: "a-long-password!" },
  };

  it("requires a user limit of at least 1 and at least one known module on onboarding", () => {
    expect(createCompanySchema.safeParse({ ...base, plan: { maxUsers: 0, modules: ["quotation"] } }).success).toBe(false);
    expect(createCompanySchema.safeParse({ ...base, plan: { maxUsers: 3, modules: [] } }).success).toBe(false);
    expect(createCompanySchema.safeParse({ ...base, plan: { maxUsers: 3, modules: ["rocket"] } }).success).toBe(false);
    expect(createCompanySchema.safeParse({ ...base, plan: { maxUsers: 3, modules: ["quotation"] } }).success).toBe(true);
  });

  it("lets the console clear limits with null and rejects an empty edit", () => {
    expect(updatePlanSchema.safeParse({ maxUsers: null, modules: null }).success).toBe(true);
    expect(updatePlanSchema.safeParse({ status: "PAUSED" }).success).toBe(false);
    expect(updatePlanSchema.safeParse({}).success).toBe(false);
  });
});
