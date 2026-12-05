/**
 * The sellable modules of the product and the rules for a company's plan.
 *
 * Pure and dependency-free so the NextAuth callbacks, API routes, the tenant
 * sidebar and the super admin console can all import it.
 *
 * Keys are the same strings the sidebar's `moduleKey` and `rbac.ts`'s
 * MODULE_TO_ACCESS_KEY already use. Dashboard, Alerts, Masters and Admin are
 * not listed: every company always gets them.
 */

export const PLATFORM_MODULES = [
  { key: "quotation", label: "Quotations", description: "Enquiries, quotations, revisions" },
  { key: "sales", label: "Order Processing", description: "Tenders, client POs, PO acceptance, orders, tracking" },
  { key: "purchase", label: "Purchase", description: "Requisitions, RFQs, supplier quotes, POs" },
  { key: "inventory", label: "Inventory", description: "GRN, stock, stock issue" },
  { key: "quality", label: "Quality", description: "Inspections, MTC, NCR, lab letters" },
  { key: "dispatch", label: "Dispatch", description: "Packing lists, dispatch notes, warehouse" },
  { key: "finance", label: "Finance", description: "Invoices, credit and debit notes, payments" },
  { key: "reports", label: "Reports", description: "Management and client status reports" },
] as const;

export type ModuleKey = (typeof PLATFORM_MODULES)[number]["key"];

export const ALL_MODULE_KEYS: string[] = PLATFORM_MODULES.map((m) => m.key);

/** Length of the free trial given to a newly onboarded company. */
export const TRIAL_MONTHS = 1;

export function trialEndFrom(start: Date): Date {
  const end = new Date(start);
  end.setMonth(end.getMonth() + TRIAL_MONTHS);
  return end;
}

/**
 * `CompanyMaster.enabledModules` is a JSON array in a LongText column.
 * null / empty / malformed means "no restriction" (every module), which is
 * what every company created before plans existed has.
 */
export function parseEnabledModules(raw: string | null | undefined): string[] | null {
  if (raw == null || raw === "") return null;
  try {
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return null;
    return parsed.map(String).filter((k) => ALL_MODULE_KEYS.includes(k));
  } catch {
    return null;
  }
}

export function serializeEnabledModules(keys: string[] | null): string | null {
  if (keys === null) return null;
  return JSON.stringify(ALL_MODULE_KEYS.filter((k) => keys.includes(k)));
}

/**
 * null list = unrestricted. Keys that are not sellable modules (masters,
 * admin, alerts) are always enabled: every company gets them.
 */
export function isModuleEnabled(enabled: string[] | null | undefined, key: string): boolean {
  if (enabled == null || !ALL_MODULE_KEYS.includes(key)) return true;
  return enabled.includes(key);
}

export type CompanyBlock = "SUSPENDED" | "TRIAL_EXPIRED";

/** Why this company's users may not sign in right now, or null if they may. */
export function companyBlockReason(
  company: { status: string; trialEndsAt: Date | string | null } | null | undefined,
  now: Date = new Date()
): CompanyBlock | null {
  if (!company) return null;
  if (company.status === "SUSPENDED") return "SUSPENDED";
  if (company.status === "TRIAL" && company.trialEndsAt && new Date(company.trialEndsAt) <= now) {
    return "TRIAL_EXPIRED";
  }
  return null;
}

/**
 * Error text thrown from NextAuth's authorize(). Prefixed so the login page
 * can recognise it and show the human message instead of "Invalid password".
 */
export const COMPANY_BLOCK_ERROR: Record<CompanyBlock, string> = {
  SUSPENDED: "COMPANY_SUSPENDED",
  TRIAL_EXPIRED: "COMPANY_TRIAL_EXPIRED",
};

export const COMPANY_BLOCK_MESSAGE: Record<string, string> = {
  COMPANY_SUSPENDED: "Your company's account is suspended. Contact your service provider.",
  COMPANY_TRIAL_EXPIRED: "Your company's free trial has ended. Contact your service provider to continue.",
};

const HEX = /^#[0-9a-fA-F]{6}$/;
export function isHexColor(value: unknown): value is string {
  return typeof value === "string" && HEX.test(value);
}
