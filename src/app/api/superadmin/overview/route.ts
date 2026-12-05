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
      select: { id: true, companyName: true, regCity: true, createdAt: true },
      orderBy: { createdAt: "desc" },
    });
    const stats = await getCompanyStats(companies.map((c) => c.id));

    const rows = companies.map((c) => ({ ...c, stats: stats.get(c.id)! }));
    const sum = (pick: (r: (typeof rows)[number]) => number) => rows.reduce((acc, r) => acc + pick(r), 0);
    const quietBefore = Date.now() - 30 * DAY;

    return NextResponse.json({
      totals: {
        companies: rows.length,
        activeUsers: sum((r) => r.stats.activeUsers),
        quotationsThisMonth: sum((r) => r.stats.quotationsThisMonth),
        invoicesThisMonth: sum((r) => r.stats.invoicesThisMonth),
        invoiceValueThisMonth: sum((r) => r.stats.invoiceValueThisMonth),
      },
      mostActive: [...rows]
        .filter((r) => r.stats.lastActivityAt)
        .sort((a, b) => (b.stats.lastActivityAt! > a.stats.lastActivityAt! ? 1 : -1))
        .slice(0, 5),
      quiet: rows.filter((r) => !r.stats.lastActivityAt || Date.parse(r.stats.lastActivityAt) < quietBefore),
      recentlyAdded: rows.slice(0, 5),
    });
  } catch (error) {
    console.error("[superadmin] overview failed:", error);
    return NextResponse.json({ error: "Failed to load overview" }, { status: 500 });
  }
}
