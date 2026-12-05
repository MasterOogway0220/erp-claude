import { describe, it, expect, vi, beforeEach } from "vitest";

const { db } = vi.hoisted(() => ({
  db: { user: { findUnique: vi.fn(), update: vi.fn() }, companyMaster: { findFirst: vi.fn() } },
}));
vi.mock("./prisma", () => ({ prisma: db, realPrisma: db }));
vi.mock("./audit", () => ({ createAuditLog: vi.fn(async () => undefined) }));
vi.mock("bcryptjs", () => ({ default: { compare: vi.fn(async () => true) } }));

import { authOptions } from "./auth";

// The credentials provider's authorize(), as NextAuth calls it.
const authorize = (creds: Record<string, string>) =>
  (authOptions.providers[0] as unknown as { options: { authorize: (c: unknown) => Promise<unknown> } }).options.authorize(creds);

const user = (role: string) => ({
  id: "u1", email: "a@x.com", name: "A", role, isActive: true, isSandbox: false, passwordHash: "h",
  companyId: role === "SUPER_ADMIN" ? null : "npipe", employee: null,
  company: role === "SUPER_ADMIN" ? null : { status: "ACTIVE", trialEndsAt: null, enabledModules: null },
});

beforeEach(() => vi.clearAllMocks());

describe("platform console sign-in (portal: platform)", () => {
  it("refuses a company admin with the right password: no session", async () => {
    db.user.findUnique.mockResolvedValue(user("ADMIN"));
    await expect(authorize({ email: "a@x.com", password: "p", portal: "platform" })).rejects.toThrow("Invalid credentials");
    expect(db.user.update).not.toHaveBeenCalled();
  });

  it("admits the super admin", async () => {
    db.user.findUnique.mockResolvedValue(user("SUPER_ADMIN"));
    await expect(authorize({ email: "a@x.com", password: "p", portal: "platform" })).resolves.toMatchObject({ role: "SUPER_ADMIN" });
  });

  it("leaves the shared /login unchanged for company users", async () => {
    db.user.findUnique.mockResolvedValue(user("ADMIN"));
    await expect(authorize({ email: "a@x.com", password: "p" })).resolves.toMatchObject({ role: "ADMIN" });
  });
});
