import { NextResponse } from "next/server";
import { checkAuth } from "@/lib/rbac";
import { realPrisma } from "@/lib/prisma";
import { parseEnabledModules } from "@/lib/platform/modules";

export const dynamic = "force-dynamic";

/**
 * GET /api/company/active
 * The signed-in user's company as the workspace chrome needs it: name, logo,
 * brand colour and the modules in its plan. For the super admin this is the
 * company they opened from the console (activeCompanyId cookie).
 *
 * Reads the real table even for the sandbox login: plan and branding belong
 * to the customer's account, and the sandbox copy lags a schema change until
 * the nightly refresh.
 */
export async function GET() {
  const { authorized, response, companyId } = await checkAuth();
  if (!authorized) return response!;
  if (!companyId) return NextResponse.json({ company: null });

  try {
    const company = await realPrisma.companyMaster.findUnique({
      where: { id: companyId },
      select: { id: true, companyName: true, companyLogoUrl: true, brandColor: true, enabledModules: true, ownCatalog: true },
    });
    if (!company) return NextResponse.json({ company: null });
    const { enabledModules, ...rest } = company;
    return NextResponse.json({ company: { ...rest, modules: parseEnabledModules(enabledModules) } });
  } catch (error) {
    console.error("[company/active] failed:", error);
    return NextResponse.json({ error: "Failed to load company" }, { status: 500 });
  }
}
