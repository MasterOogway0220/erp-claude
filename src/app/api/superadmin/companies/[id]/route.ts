import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireSuperAdmin } from "@/lib/platform/guard";
import { getCompanyStats, getMonthlyTrend, emptyStats } from "@/lib/platform/stats";
import { updateCompanySchema, firstIssue } from "@/lib/platform/schemas";
import { createAuditLog } from "@/lib/audit";
import { parseEnabledModules } from "@/lib/platform/modules";

export const dynamic = "force-dynamic";

type Params = { params: Promise<{ id: string }> };

const COMPANY_SELECT = {
  id: true,
  companyName: true,
  companyType: true,
  regAddressLine1: true,
  regAddressLine2: true,
  regCity: true,
  regState: true,
  regPincode: true,
  gstNo: true,
  panNo: true,
  email: true,
  telephoneNo: true,
  website: true,
  companyLogoUrl: true,
  brandColor: true,
  loginSlug: true,
  customDomain: true,
  status: true,
  trialEndsAt: true,
  maxUsers: true,
  enabledModules: true,
  createdAt: true,
  updatedAt: true,
} as const;

/**
 * GET /api/superadmin/companies/:id
 * Everything the console's company page shows: details, usage stats, a
 * six-month trend, the user list and the latest activity.
 */
export async function GET(_request: NextRequest, { params }: Params) {
  const guard = await requireSuperAdmin();
  if (!guard.ok) return guard.response;

  try {
    const { id } = await params;
    const company = await prisma.companyMaster.findFirst({
      where: { id, deletedAt: null },
      select: COMPANY_SELECT,
    });
    if (!company) return NextResponse.json({ error: "Company not found" }, { status: 404 });

    const [stats, trend, users, recentActivity] = await Promise.all([
      getCompanyStats([id]),
      getMonthlyTrend(id),
      prisma.user.findMany({
        where: { companyId: id },
        select: { id: true, name: true, email: true, role: true, isActive: true, lastLogin: true, createdAt: true },
        orderBy: [{ isActive: "desc" }, { name: "asc" }],
      }),
      prisma.auditLog.findMany({
        where: { companyId: id },
        select: {
          id: true,
          tableName: true,
          action: true,
          timestamp: true,
          user: { select: { name: true } },
        },
        orderBy: { timestamp: "desc" },
        take: 15,
      }),
    ]);

    const { enabledModules, ...rest } = company;
    return NextResponse.json({
      company: { ...rest, modules: parseEnabledModules(enabledModules) },
      stats: stats.get(id) ?? emptyStats(),
      trend,
      users,
      recentActivity,
    });
  } catch (error) {
    console.error("[superadmin] company detail failed:", error);
    return NextResponse.json({ error: "Failed to load company" }, { status: 500 });
  }
}

/** PATCH /api/superadmin/companies/:id - edit a company's registration details. */
export async function PATCH(request: NextRequest, { params }: Params) {
  const guard = await requireSuperAdmin();
  if (!guard.ok) return guard.response;

  const { id } = await params;
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }
  const parsed = updateCompanySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: firstIssue(parsed.error) }, { status: 400 });
  }

  // .partial() still runs each field's transform, turning an absent optional
  // field into null; keep only the keys the caller actually sent.
  const sent = body as Record<string, unknown>;
  const data = Object.fromEntries(Object.entries(parsed.data).filter(([key]) => key in sent));
  if (Object.keys(data).length === 0) {
    return NextResponse.json({ error: "Nothing to update" }, { status: 400 });
  }

  try {
    const exists = await prisma.companyMaster.findFirst({ where: { id, deletedAt: null }, select: { id: true } });
    if (!exists) return NextResponse.json({ error: "Company not found" }, { status: 404 });

    const { enabledModules, ...company } = await prisma.companyMaster.update({ where: { id }, data, select: COMPANY_SELECT });
    await createAuditLog({
      tableName: "CompanyMaster",
      recordId: id,
      action: "UPDATE",
      newValue: `Platform admin edited: ${Object.keys(data).join(", ")}`,
      userId: guard.session.user.id,
      companyId: id,
    });
    return NextResponse.json({ company: { ...company, modules: parseEnabledModules(enabledModules) } });
  } catch (error) {
    console.error("[superadmin] update company failed:", error);
    return NextResponse.json({ error: "Failed to update company" }, { status: 500 });
  }
}

/**
 * DELETE /api/superadmin/companies/[id] { confirmName }
 *
 * Removes a customer company from the platform. A soft delete: the company
 * disappears from the console, its sign-in links stop working and every one
 * of its users is refused at sign-in (status SUSPENDED, checked at login and
 * every few minutes for open sessions). Its records are kept, so a company
 * deleted by mistake can be restored. The caller must type the company's
 * exact name, so a wrong click cannot remove a live customer.
 */
export async function DELETE(request: NextRequest, { params }: Params) {
  const guard = await requireSuperAdmin();
  if (!guard.ok) return guard.response;
  const { id } = await params;

  let confirmName: unknown;
  try {
    ({ confirmName } = await request.json());
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  try {
    const company = await prisma.companyMaster.findFirst({
      where: { id, deletedAt: null },
      select: { id: true, companyName: true, status: true },
    });
    if (!company) return NextResponse.json({ error: "Company not found" }, { status: 404 });
    if (typeof confirmName !== "string" || confirmName.trim() !== company.companyName.trim()) {
      return NextResponse.json({ error: "Type the company name exactly as shown to confirm." }, { status: 400 });
    }

    await prisma.companyMaster.update({
      where: { id },
      data: { deletedAt: new Date(), status: "SUSPENDED" },
    });
    await createAuditLog({
      tableName: "CompanyMaster",
      recordId: id,
      action: "DELETE",
      oldValue: `status ${company.status}`,
      newValue: `Platform admin deleted ${company.companyName} (soft delete; data kept, users blocked)`,
      userId: guard.session.user.id,
      companyId: id,
    });
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("[superadmin] delete company failed:", error);
    return NextResponse.json({ error: "Failed to delete company" }, { status: 500 });
  }
}
