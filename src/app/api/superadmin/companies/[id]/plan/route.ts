import { NextRequest, NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { requireSuperAdmin } from "@/lib/platform/guard";
import { updatePlanSchema, firstIssue } from "@/lib/platform/schemas";
import { serializeEnabledModules, trialEndFrom } from "@/lib/platform/modules";
import { createAuditLog } from "@/lib/audit";

export const dynamic = "force-dynamic";

type Params = { params: Promise<{ id: string }> };

/**
 * PATCH /api/superadmin/companies/:id/plan
 * Change a customer's plan: status (trial / active / suspended), trial end,
 * user limit, enabled modules. Takes effect for signed-in users within the
 * 5-minute session re-verify (src/lib/auth.ts); new logins immediately.
 */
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
  const parsed = updatePlanSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: firstIssue(parsed.error) }, { status: 400 });
  }
  const plan = parsed.data;

  try {
    const current = await prisma.companyMaster.findFirst({
      where: { id, deletedAt: null },
      select: { id: true, trialEndsAt: true },
    });
    if (!current) return NextResponse.json({ error: "Company not found" }, { status: 404 });

    const data: Prisma.CompanyMasterUpdateInput = {};
    if (plan.status !== undefined) data.status = plan.status;
    if (plan.trialEndsAt !== undefined) data.trialEndsAt = plan.trialEndsAt ? new Date(plan.trialEndsAt) : null;
    if (plan.maxUsers !== undefined) data.maxUsers = plan.maxUsers;
    if (plan.modules !== undefined) data.enabledModules = serializeEnabledModules(plan.modules);
    // Moving to TRIAL with no end date would be a trial that never ends.
    if (plan.status === "TRIAL" && plan.trialEndsAt === undefined && !current.trialEndsAt) {
      data.trialEndsAt = trialEndFrom(new Date());
    }

    await prisma.companyMaster.update({ where: { id }, data });
    await createAuditLog({
      tableName: "CompanyMaster",
      recordId: id,
      action: plan.status !== undefined ? "STATUS_CHANGE" : "UPDATE",
      newValue: `Platform admin changed plan: ${JSON.stringify(plan)}`.slice(0, 1000),
      userId: guard.session.user.id,
      companyId: id,
    });
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("[superadmin] update plan failed:", error);
    return NextResponse.json({ error: "Failed to update plan" }, { status: 500 });
  }
}
