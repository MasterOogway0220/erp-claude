import { prisma } from "@/lib/prisma";

/**
 * Cross-company usage numbers for the super admin console.
 *
 * Every function here reads across ALL companies on purpose, so it must only
 * be called from a route that has passed requireSuperAdmin(). Counts are taken
 * with one groupBy per table rather than one query per company, so the cost is
 * fixed no matter how many companies exist (the shared-hosting database caps
 * connections at 75).
 */

export interface CompanyStats {
  activeUsers: number;
  totalUsers: number;
  employees: number;
  quotations: number;
  quotationsThisMonth: number;
  salesOrders: number;
  purchaseOrders: number;
  invoices: number;
  invoicesThisMonth: number;
  invoiceValueThisMonth: number;
  lastActivityAt: string | null;
  lastLoginAt: string | null;
}

const EMPTY: CompanyStats = {
  activeUsers: 0,
  totalUsers: 0,
  employees: 0,
  quotations: 0,
  quotationsThisMonth: 0,
  salesOrders: 0,
  purchaseOrders: 0,
  invoices: 0,
  invoicesThisMonth: 0,
  invoiceValueThisMonth: 0,
  lastActivityAt: null,
  lastLoginAt: null,
};

export function startOfMonth(now = new Date()): Date {
  return new Date(now.getFullYear(), now.getMonth(), 1);
}

/** Map a groupBy result to companyId -> value, dropping rows without a company. */
function byCompany<R extends { companyId: string | null }>(
  rows: R[],
  pick: (row: R) => number | string | null
): Map<string, number | string | null> {
  const map = new Map<string, number | string | null>();
  for (const row of rows) if (row.companyId) map.set(row.companyId, pick(row));
  return map;
}

/**
 * Stats for the given companies (or every company when `companyIds` is
 * omitted). Returns a map keyed by company id; companies with no activity get
 * zeroes rather than being absent.
 */
export async function getCompanyStats(companyIds?: string[]): Promise<Map<string, CompanyStats>> {
  const scope = companyIds ? { companyId: { in: companyIds } } : { companyId: { not: null } };
  const monthStart = startOfMonth();

  const [
    users,
    activeUsers,
    employees,
    quotations,
    quotationsMonth,
    salesOrders,
    purchaseOrders,
    invoices,
    invoicesMonth,
    lastActivity,
    lastLogin,
  ] = await Promise.all([
    prisma.user.groupBy({ by: ["companyId"], where: scope, _count: { _all: true } }),
    prisma.user.groupBy({ by: ["companyId"], where: { ...scope, isActive: true }, _count: { _all: true } }),
    prisma.employeeMaster.groupBy({ by: ["companyId"], where: scope, _count: { _all: true } }),
    prisma.quotation.groupBy({ by: ["companyId"], where: { ...scope, deletedAt: null }, _count: { _all: true } }),
    prisma.quotation.groupBy({
      by: ["companyId"],
      where: { ...scope, deletedAt: null, createdAt: { gte: monthStart } },
      _count: { _all: true },
    }),
    prisma.salesOrder.groupBy({ by: ["companyId"], where: scope, _count: { _all: true } }),
    prisma.purchaseOrder.groupBy({ by: ["companyId"], where: scope, _count: { _all: true } }),
    prisma.invoice.groupBy({ by: ["companyId"], where: { ...scope, status: { not: "CANCELLED" } }, _count: { _all: true } }),
    prisma.invoice.groupBy({
      by: ["companyId"],
      where: { ...scope, status: { not: "CANCELLED" }, invoiceDate: { gte: monthStart } },
      _count: { _all: true },
      _sum: { totalAmount: true },
    }),
    prisma.auditLog.groupBy({ by: ["companyId"], where: scope, _max: { timestamp: true } }),
    prisma.user.groupBy({ by: ["companyId"], where: scope, _max: { lastLogin: true } }),
  ]);

  const maps = {
    totalUsers: byCompany(users, (r) => r._count._all),
    activeUsers: byCompany(activeUsers, (r) => r._count._all),
    employees: byCompany(employees, (r) => r._count._all),
    quotations: byCompany(quotations, (r) => r._count._all),
    quotationsThisMonth: byCompany(quotationsMonth, (r) => r._count._all),
    salesOrders: byCompany(salesOrders, (r) => r._count._all),
    purchaseOrders: byCompany(purchaseOrders, (r) => r._count._all),
    invoices: byCompany(invoices, (r) => r._count._all),
    invoicesThisMonth: byCompany(invoicesMonth, (r) => r._count._all),
    invoiceValueThisMonth: byCompany(invoicesMonth, (r) => Number(r._sum.totalAmount ?? 0)),
    lastActivityAt: byCompany(lastActivity, (r) => r._max.timestamp?.toISOString() ?? null),
    lastLoginAt: byCompany(lastLogin, (r) => r._max.lastLogin?.toISOString() ?? null),
  };

  const ids = new Set<string>(companyIds ?? []);
  for (const map of Object.values(maps)) for (const id of map.keys()) ids.add(id);

  const result = new Map<string, CompanyStats>();
  for (const id of ids) {
    const stats: CompanyStats = { ...EMPTY };
    for (const [key, map] of Object.entries(maps) as [keyof CompanyStats, Map<string, number | string | null>][]) {
      if (map.has(id)) (stats as unknown as Record<string, unknown>)[key] = map.get(id);
    }
    result.set(id, stats);
  }
  return result;
}

export function emptyStats(): CompanyStats {
  return { ...EMPTY };
}

export interface MonthPoint {
  month: string; // yyyy-MM
  quotations: number;
  invoiceValue: number;
}

/** Last `months` calendar months (oldest first) of quotations raised and invoice value for one company. */
export async function getMonthlyTrend(companyId: string, months = 6): Promise<MonthPoint[]> {
  const now = new Date();
  const from = new Date(now.getFullYear(), now.getMonth() - (months - 1), 1);

  const [quotes, invoices] = await Promise.all([
    prisma.quotation.findMany({
      where: { companyId, deletedAt: null, createdAt: { gte: from } },
      select: { createdAt: true },
    }),
    prisma.invoice.findMany({
      where: { companyId, status: { not: "CANCELLED" }, invoiceDate: { gte: from } },
      select: { invoiceDate: true, totalAmount: true },
    }),
  ]);

  const key = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
  const points = new Map<string, MonthPoint>();
  for (let i = 0; i < months; i++) {
    const d = new Date(from.getFullYear(), from.getMonth() + i, 1);
    points.set(key(d), { month: key(d), quotations: 0, invoiceValue: 0 });
  }
  for (const q of quotes) {
    const p = points.get(key(q.createdAt));
    if (p) p.quotations += 1;
  }
  for (const inv of invoices) {
    const p = points.get(key(inv.invoiceDate));
    if (p) p.invoiceValue += Number(inv.totalAmount);
  }
  return [...points.values()];
}
