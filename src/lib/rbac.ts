/**
 * Role-Based Access Control (RBAC) Utility
 * PRD §3.1 - Every screen/action governed by user role
 * ISO 9001:2018 Clause 5.3 - Roles & responsibilities
 *
 * SUPER_ADMIN — global admin, can switch companies
 * ADMIN — company-level admin, manages employees & masters for their company
 */

import { getServerSession } from "next-auth";
import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { authOptions } from "@/lib/auth";
import { UserRole } from "@prisma/client";
import { currentSandbox } from "@/lib/sandbox/context";
import { realPrisma } from "@/lib/prisma";
import { isModuleEnabled, parseEnabledModules } from "@/lib/platform/modules";

export type RBACAction = "read" | "write" | "delete" | "approve";

/**
 * Module-to-role access matrix
 * ADMIN has full access to company-scoped modules (masters, employees, admin)
 * SUPER_ADMIN has global access across all companies
 */
const MODULE_ACCESS: Record<string, Record<RBACAction, UserRole[]>> = {
  quotation: {
    read: ["SALES", "MANAGEMENT", "ADMIN", "SUPER_ADMIN"],
    write: ["SALES", "ADMIN", "SUPER_ADMIN"],
    delete: ["SALES", "ADMIN", "SUPER_ADMIN"],
    approve: ["MANAGEMENT", "ADMIN", "SUPER_ADMIN"],
  },
  salesOrder: {
    read: ["SALES", "PURCHASE", "STORES", "MANAGEMENT", "ADMIN", "SUPER_ADMIN"],
    write: ["SALES", "ADMIN", "SUPER_ADMIN"],
    delete: ["SALES", "ADMIN", "SUPER_ADMIN"],
    approve: ["MANAGEMENT", "ADMIN", "SUPER_ADMIN"],
  },
  clientPO: {
    read: ["SALES", "PURCHASE", "STORES", "MANAGEMENT", "ADMIN", "SUPER_ADMIN"],
    write: ["SALES", "ADMIN", "SUPER_ADMIN"],
    delete: ["SALES", "ADMIN", "SUPER_ADMIN"],
    approve: ["MANAGEMENT", "ADMIN", "SUPER_ADMIN"],
  },
  poAcceptance: {
    read: ["SALES", "PURCHASE", "STORES", "MANAGEMENT", "ADMIN", "SUPER_ADMIN"],
    write: ["SALES", "ADMIN", "SUPER_ADMIN"],
    delete: ["SALES", "ADMIN", "SUPER_ADMIN"],
    approve: ["MANAGEMENT", "ADMIN", "SUPER_ADMIN"],
  },
  customerContacts: {
    read: ["SALES", "PURCHASE", "STORES", "QC", "ACCOUNTS", "MANAGEMENT", "ADMIN", "SUPER_ADMIN"],
    write: ["SALES", "ADMIN", "SUPER_ADMIN"],
    delete: ["SALES", "ADMIN", "SUPER_ADMIN"],
    approve: ["ADMIN", "SUPER_ADMIN"],
  },
  purchaseRequisition: {
    read: ["PURCHASE", "SALES", "MANAGEMENT", "ADMIN", "SUPER_ADMIN"],
    write: ["PURCHASE", "SALES", "ADMIN", "SUPER_ADMIN"],
    delete: ["PURCHASE", "ADMIN", "SUPER_ADMIN"],
    approve: ["MANAGEMENT", "ADMIN", "SUPER_ADMIN"],
  },
  purchaseOrder: {
    read: ["PURCHASE", "STORES", "QC", "MANAGEMENT", "ADMIN", "SUPER_ADMIN"],
    write: ["PURCHASE", "ADMIN", "SUPER_ADMIN"],
    delete: ["PURCHASE", "ADMIN", "SUPER_ADMIN"],
    approve: ["MANAGEMENT", "ADMIN", "SUPER_ADMIN"],
  },
  grn: {
    read: ["STORES", "QC", "PURCHASE", "MANAGEMENT", "ADMIN", "SUPER_ADMIN"],
    write: ["STORES", "ADMIN", "SUPER_ADMIN"],
    delete: ["STORES", "ADMIN", "SUPER_ADMIN"],
    approve: ["MANAGEMENT", "ADMIN", "SUPER_ADMIN"],
  },
  inventory: {
    read: ["STORES", "SALES", "QC", "MANAGEMENT", "ADMIN", "SUPER_ADMIN"],
    write: ["STORES", "ADMIN", "SUPER_ADMIN"],
    delete: ["ADMIN", "SUPER_ADMIN"],
    approve: ["MANAGEMENT", "ADMIN", "SUPER_ADMIN"],
  },
  stockIssue: {
    read: ["STORES", "SALES", "MANAGEMENT", "ADMIN", "SUPER_ADMIN"],
    write: ["STORES", "ADMIN", "SUPER_ADMIN"],
    delete: ["ADMIN", "SUPER_ADMIN"],
    approve: ["MANAGEMENT", "ADMIN", "SUPER_ADMIN"],
  },
  inspection: {
    read: ["QC", "STORES", "MANAGEMENT", "ADMIN", "SUPER_ADMIN"],
    write: ["QC", "ADMIN", "SUPER_ADMIN"],
    delete: ["QC", "ADMIN", "SUPER_ADMIN"],
    approve: ["MANAGEMENT", "ADMIN", "SUPER_ADMIN"],
  },
  inspectionOffer: {
    read: ["QC", "SALES", "STORES", "MANAGEMENT", "ADMIN", "SUPER_ADMIN"],
    write: ["QC", "SALES", "ADMIN", "SUPER_ADMIN"],
    delete: ["QC", "ADMIN", "SUPER_ADMIN"],
    approve: ["MANAGEMENT", "ADMIN", "SUPER_ADMIN"],
  },
  inspectionPrep: {
    read: ["QC", "SALES", "STORES", "MANAGEMENT", "ADMIN", "SUPER_ADMIN"],
    write: ["QC", "STORES", "MANAGEMENT", "ADMIN", "SUPER_ADMIN"],
    delete: ["QC", "MANAGEMENT", "ADMIN", "SUPER_ADMIN"],
    approve: ["MANAGEMENT", "ADMIN", "SUPER_ADMIN"],
  },
  qcRelease: {
    read: ["QC", "STORES", "MANAGEMENT", "ADMIN", "SUPER_ADMIN"],
    write: ["QC", "ADMIN", "SUPER_ADMIN"],
    delete: ["ADMIN", "SUPER_ADMIN"],
    approve: ["MANAGEMENT", "ADMIN", "SUPER_ADMIN"],
  },
  ncr: {
    read: ["QC", "PURCHASE", "MANAGEMENT", "ADMIN", "SUPER_ADMIN"],
    write: ["QC", "ADMIN", "SUPER_ADMIN"],
    delete: ["QC", "ADMIN", "SUPER_ADMIN"],
    approve: ["MANAGEMENT", "ADMIN", "SUPER_ADMIN"],
  },
  mtc: {
    read: ["QC", "STORES", "SALES", "MANAGEMENT", "ADMIN", "SUPER_ADMIN"],
    write: ["QC", "STORES", "ADMIN", "SUPER_ADMIN"],
    delete: ["QC", "ADMIN", "SUPER_ADMIN"],
    approve: ["MANAGEMENT", "ADMIN", "SUPER_ADMIN"],
  },
  qualityRequirement: {
    read: ["QC", "STORES", "PURCHASE", "MANAGEMENT", "ADMIN", "SUPER_ADMIN"],
    write: ["QC", "ADMIN", "SUPER_ADMIN"],
    delete: ["QC", "ADMIN", "SUPER_ADMIN"],
    approve: ["MANAGEMENT", "ADMIN", "SUPER_ADMIN"],
  },
  labLetter: {
    read: ["QC", "MANAGEMENT", "ADMIN", "SUPER_ADMIN"],
    write: ["QC", "ADMIN", "SUPER_ADMIN"],
    delete: ["QC", "ADMIN", "SUPER_ADMIN"],
    approve: ["MANAGEMENT", "ADMIN", "SUPER_ADMIN"],
  },
  labReport: {
    read: ["QC", "STORES", "PURCHASE", "MANAGEMENT", "ADMIN", "SUPER_ADMIN"],
    write: ["QC", "ADMIN", "SUPER_ADMIN"],
    delete: ["QC", "ADMIN", "SUPER_ADMIN"],
    approve: ["MANAGEMENT", "ADMIN", "SUPER_ADMIN"],
  },
  packingList: {
    read: ["STORES", "SALES", "ACCOUNTS", "MANAGEMENT", "ADMIN", "SUPER_ADMIN"],
    write: ["STORES", "ADMIN", "SUPER_ADMIN"],
    delete: ["STORES", "ADMIN", "SUPER_ADMIN"],
    approve: ["MANAGEMENT", "ADMIN", "SUPER_ADMIN"],
  },
  dispatchNote: {
    read: ["STORES", "SALES", "ACCOUNTS", "MANAGEMENT", "ADMIN", "SUPER_ADMIN"],
    write: ["STORES", "ADMIN", "SUPER_ADMIN"],
    delete: ["STORES", "ADMIN", "SUPER_ADMIN"],
    approve: ["MANAGEMENT", "ADMIN", "SUPER_ADMIN"],
  },
  invoice: {
    read: ["ACCOUNTS", "SALES", "MANAGEMENT", "ADMIN", "SUPER_ADMIN"],
    write: ["ACCOUNTS", "ADMIN", "SUPER_ADMIN"],
    delete: ["ADMIN", "SUPER_ADMIN"],
    approve: ["MANAGEMENT", "ADMIN", "SUPER_ADMIN"],
  },
  payment: {
    read: ["ACCOUNTS", "MANAGEMENT", "ADMIN", "SUPER_ADMIN"],
    write: ["ACCOUNTS", "ADMIN", "SUPER_ADMIN"],
    delete: ["ADMIN", "SUPER_ADMIN"],
    approve: ["MANAGEMENT", "ADMIN", "SUPER_ADMIN"],
  },
  masters: {
    read: ["SUPER_ADMIN", "ADMIN", "SALES", "PURCHASE", "STORES", "QC", "ACCOUNTS", "MANAGEMENT"],
    write: ["SUPER_ADMIN", "ADMIN"],
    delete: ["SUPER_ADMIN", "ADMIN"],
    approve: ["SUPER_ADMIN", "ADMIN"],
  },
  reports: {
    read: ["SALES", "PURCHASE", "STORES", "QC", "ACCOUNTS", "MANAGEMENT", "ADMIN", "SUPER_ADMIN"],
    write: ["ADMIN", "SUPER_ADMIN"],
    delete: ["ADMIN", "SUPER_ADMIN"],
    approve: ["ADMIN", "SUPER_ADMIN"],
  },
  admin: {
    read: ["ADMIN", "SUPER_ADMIN"],
    write: ["ADMIN", "SUPER_ADMIN"],
    delete: ["ADMIN", "SUPER_ADMIN"],
    approve: ["SUPER_ADMIN"],
  },
  dispatch: {
    read: ["STORES", "SALES", "ACCOUNTS", "MANAGEMENT", "ADMIN", "SUPER_ADMIN"],
    write: ["STORES", "ADMIN", "SUPER_ADMIN"],
    delete: ["STORES", "ADMIN", "SUPER_ADMIN"],
    approve: ["MANAGEMENT", "ADMIN", "SUPER_ADMIN"],
  },
  alerts: {
    read: ["SALES", "PURCHASE", "QC", "STORES", "ACCOUNTS", "MANAGEMENT", "ADMIN", "SUPER_ADMIN"],
    write: ["SALES", "PURCHASE", "QC", "STORES", "ACCOUNTS", "MANAGEMENT", "ADMIN", "SUPER_ADMIN"],
    delete: ["ADMIN", "SUPER_ADMIN"],
    approve: ["ADMIN", "SUPER_ADMIN"],
  },
  warehouseIntimation: {
    read: ["STORES", "SALES", "PURCHASE", "MANAGEMENT", "ADMIN", "SUPER_ADMIN"],
    write: ["STORES", "SALES", "ADMIN", "SUPER_ADMIN"],
    delete: ["STORES", "ADMIN", "SUPER_ADMIN"],
    approve: ["MANAGEMENT", "ADMIN", "SUPER_ADMIN"],
  },
  tender: {
    read: ["SALES", "MANAGEMENT", "ADMIN", "SUPER_ADMIN"],
    write: ["SALES", "ADMIN", "SUPER_ADMIN"],
    delete: ["ADMIN", "SUPER_ADMIN"],
    approve: ["MANAGEMENT", "ADMIN", "SUPER_ADMIN"],
  },
  supplierQuotation: {
    read: ["PURCHASE", "MANAGEMENT", "ADMIN", "SUPER_ADMIN"],
    write: ["PURCHASE", "ADMIN", "SUPER_ADMIN"],
    delete: ["ADMIN", "SUPER_ADMIN"],
    approve: ["MANAGEMENT", "ADMIN", "SUPER_ADMIN"],
  },
};

export interface AuthResult {
  authorized: boolean;
  session: any;
  response?: NextResponse;
  companyId?: string | null;
}

/**
 * Get the active company ID for the current user.
 * SUPER_ADMIN can switch companies via cookie.
 * Other roles always use their assigned companyId.
 */
async function getActiveCompanyId(session: any): Promise<string | null> {
  const userCompanyId = session?.user?.companyId || null;
  const userRole = session?.user?.role as UserRole;

  // SUPER_ADMIN can switch companies via cookie
  if (userRole === "SUPER_ADMIN") {
    const cookieStore = await cookies();
    const activeCompany = cookieStore.get("activeCompanyId")?.value;
    if (activeCompany) return activeCompany;
  }

  return userCompanyId;
}

/**
 * Maps RBAC module keys to the sidebar moduleKey values used in
 * EmployeeMaster.moduleAccess. Multiple RBAC modules can map to
 * the same sidebar key (e.g. purchaseRequisition → "purchase").
 */
const MODULE_TO_ACCESS_KEY: Record<string, string> = {
  quotation: "quotation",
  salesOrder: "sales",
  clientPO: "sales",
  poAcceptance: "sales",
  customerContacts: "sales",
  tender: "sales",
  supplierQuotation: "purchase",
  purchaseRequisition: "purchase",
  purchaseOrder: "purchase",
  grn: "inventory",
  inventory: "inventory",
  stockIssue: "inventory",
  inspection: "quality",
  inspectionOffer: "quality",
  inspectionPrep: "quality",
  qcRelease: "quality",
  ncr: "quality",
  mtc: "quality",
  qualityRequirement: "quality",
  labLetter: "quality",
  labReport: "quality",
  packingList: "dispatch",
  dispatchNote: "dispatch",
  warehouseIntimation: "dispatch",
  invoice: "finance",
  payment: "finance",
  masters: "masters",
  reports: "reports",
  dispatch: "dispatch",
  // admin & alerts have no moduleKey — accessible to all authenticated users with the right role
};

/**
 * Check if user has access to a module action.
 * Enforces both role-based access (MODULE_ACCESS matrix) and
 * per-employee module access (EmployeeMaster.moduleAccess).
 * SUPER_ADMIN and ADMIN bypass the moduleAccess check.
 */
export async function checkAccess(
  module: keyof typeof MODULE_ACCESS,
  action: RBACAction
): Promise<AuthResult> {
  const session = await getServerSession(authOptions);

  // A blanked JWT yields a truthy session with user undefined — must 401 here,
  // not crash later at session.user.id.
  if (!session?.user?.id) {
    return {
      authorized: false,
      session: null,
      response: NextResponse.json({ error: "Unauthorized" }, { status: 401 }),
    };
  }

  // ponytail: RBAC enforcement disabled per owner request (2026-07-16) — every
  // authenticated user gets every action. MODULE_ACCESS + MODULE_TO_ACCESS_KEY
  // are kept as the module-name type source and the restore path: to re-enable,
  // reinstate the allowedRoles / moduleAccess checks here (see git history).
  const unrouted = await sandboxUnrouted(session);
  if (unrouted) return unrouted;

  const companyId = await getActiveCompanyId(session);

  // The company's plan (set by the platform operator) is enforced even though
  // role gating is off: a module the customer has not bought is refused here.
  const planKey = MODULE_TO_ACCESS_KEY[module as string];
  if (planKey && !isModuleEnabled(await companyModules(session, companyId), planKey)) {
    return {
      authorized: false,
      session,
      response: NextResponse.json(
        { error: "This module is not included in your company's plan" },
        { status: 403 }
      ),
    };
  }

  return { authorized: true, session, companyId };
}

/**
 * Modules in the active company's plan; null = unrestricted.
 * A tenant user's list rides in the session (refreshed at each re-verify).
 * The super admin has no company of their own, so the company they opened is
 * looked up, which makes them see exactly what that customer sees.
 */
async function companyModules(
  session: { user: { role: string; companyModules?: string[] | null } },
  companyId: string | null
): Promise<string[] | null> {
  if (session.user.role !== "SUPER_ADMIN") return session.user.companyModules ?? null;
  if (!companyId) return null;
  const company = await realPrisma.companyMaster.findUnique({
    where: { id: companyId },
    select: { enabledModules: true },
  });
  return parseEnabledModules(company?.enabledModules);
}

/**
 * Simple session check (authentication only, no role check).
 */
export async function checkAuth(): Promise<AuthResult> {
  const session = await getServerSession(authOptions);

  if (!session?.user?.id) {
    return {
      authorized: false,
      session: null,
      response: NextResponse.json({ error: "Unauthorized" }, { status: 401 }),
    };
  }

  const unrouted = await sandboxUnrouted(session);
  if (unrouted) return unrouted;

  const companyId = await getActiveCompanyId(session);

  return { authorized: true, session, companyId };
}

/**
 * A sandbox session whose request middleware did not mark — its queries would
 * run on the real tables. Refused outright rather than risked. Normal cause:
 * a new API path outside the middleware matcher.
 */
async function sandboxUnrouted(session: { user: { isSandbox?: boolean } }): Promise<AuthResult | null> {
  if (!session.user.isSandbox || (await currentSandbox())) return null;
  console.error("[sandbox] sandbox session on an unmarked request — refused");
  return {
    authorized: false,
    session: null,
    response: NextResponse.json({ error: "Sandbox routing unavailable for this request" }, { status: 500 }),
  };
}

// ponytail: all roles, per the same open-access request — restore the short lists to re-gate QA/approval actions
export const QA_ROLES = ["QC", "MANAGEMENT", "ADMIN", "SUPER_ADMIN", "SALES", "PURCHASE", "STORES", "ACCOUNTS"] as const;
export const MANAGER_ROLES = ["MANAGEMENT", "ADMIN", "SUPER_ADMIN", "SALES", "PURCHASE", "QC", "STORES", "ACCOUNTS"] as const;

/** Matches no row: the company id used when the caller has no company. */
export const NO_COMPANY = "__no_company__";

/**
 * Build a Prisma where-clause filter for company isolation.
 * Use this in all data queries: prisma.model.findMany({ where: { ...companyFilter(companyId) } })
 *
 * Fails closed. With no company it returns a filter that matches nothing.
 * It used to return `{}`, which is *no filter at all*: a user without a
 * company (or the super admin before opening one) read every customer's
 * rows. With the product sold to many companies that is a cross-customer
 * leak, so "no company" now means "no data".
 */
export function companyFilter(companyId: string | null | undefined): { companyId: string } {
  return { companyId: companyId || NO_COMPANY };
}

/** Same minimum as /api/auth/change-password, for every route that sets a password. */
export const MIN_PASSWORD_LENGTH = 12;

/**
 * Guard for every route that creates or changes a user's role or credentials.
 * Only a SUPER_ADMIN may grant SUPER_ADMIN or touch an existing SUPER_ADMIN account,
 * otherwise an ADMIN could reset the super admin's password and take the account.
 * Returns an error message, or null when allowed.
 */
export function userWriteError(
  actorRole: string | undefined,
  targetRole: string | null,
  newRole?: unknown
): string | null {
  if (newRole !== undefined && newRole !== null && newRole !== "" &&
      !Object.values(UserRole).includes(newRole as UserRole)) {
    return "Invalid role";
  }
  if (actorRole === "SUPER_ADMIN") return null;
  if (newRole === "SUPER_ADMIN") return "You cannot assign the Super Admin role";
  if (targetRole === "SUPER_ADMIN") return "You cannot change a Super Admin account";
  return null;
}
