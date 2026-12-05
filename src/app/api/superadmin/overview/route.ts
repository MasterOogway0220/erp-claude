import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireSuperAdmin } from "@/lib/platform/guard";
import { getCompanyStats } from "@/lib/platform/stats";

export const dynamic = "force-dynamic";

const DAY = 24 * 60 * 60 * 1000;

/**
 * GET /api/superadmin/overview
 * Platform-wide totals plus the two lists an operator acts on: the most
 * active companies and the ones that have gone quiet (a churn signal).
 */
export async function GET() {
  const guard = await requireSuperAdmin();
  if (!guard.ok) return guard.response;

  try {
    const companies = await prisma.companyMaster.findMany({
      where: { deletedAt: null },
      select: { id: true, companyName: true, regCity: true, createdAt: true, status: true, trialEndsAt: true },
      orderBy: { createdAt: "desc" },
    });
    const [stats, usersWithoutCompany] = await Promise.all([
      getCompanyStats(companies.map((c) => c.id)),
      // Tenant logins with no company see no data at all (companyFilter fails
      // closed). They need assigning to their company.
      prisma.user.findMany({
        where: { companyId: null, role: { not: "SUPER_ADMIN" }, isSandbox: false },
        select: { id: true, name: true, email: true, role: true, isActive: true },
        orderBy: { name: "asc" },
      }),
    ]);

    const rows = companies.map((c) => ({ ...c, stats: stats.get(c.id)! }));
    const sum = (pick: (r: (typeof rows)[number]) => number) => rows.reduce((acc, r) => acc + pick(r), 0);
    const quietBefore = Date.now() - 30 * DAY;
    const soon = Date.now() + 7 * DAY;

    return NextResponse.json({
      totals: {
        companies: rows.length,
        activeUsers: sum((r) => r.stats.activeUsers),
        quotationsThisMonth: sum((r) => r.stats.quotationsThisMonth),
        invoicesThisMonth: sum((r) => r.stats.invoicesThisMonth),
        invoiceValueThisMonth: sum((r) => r.stats.invoiceValueThisMonth),
        onTrial: rows.filter((r) => r.status === "TRIAL").length,
        suspended: rows.filter((r) => r.status === "SUSPENDED").length,
      },
      // Includes trials already past their end: those users are locked out
      // until the operator activates or extends them.
      trialsEnding: rows
        .filter((r) => r.status === "TRIAL" && r.trialEndsAt && r.trialEndsAt.getTime() <= soon)
        .sort((a, b) => a.trialEndsAt!.getTime() - b.trialEndsAt!.getTime()),
      mostActive: [...rows]
        .filter((r) => r.stats.lastActivityAt)
        .sort((a, b) => (b.stats.lastActivityAt! > a.stats.lastActivityAt! ? 1 : -1))
        .slice(0, 5),
      quiet: rows.filter((r) => !r.stats.lastActivityAt || Date.parse(r.stats.lastActivityAt) < quietBefore),
      recentlyAdded: rows.slice(0, 5),
      usersWithoutCompany,
    });
  } catch (error) {
    console.error("[superadmin] overview failed:", error);
    return NextResponse.json({ error: "Failed to load overview" }, { status: 500 });
  }
}
