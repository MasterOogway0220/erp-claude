import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { requireSuperAdmin } from "@/lib/platform/guard";
import { getCompanyStats, emptyStats } from "@/lib/platform/stats";
import { createCompanySchema, firstIssue } from "@/lib/platform/schemas";
import { createAuditLog } from "@/lib/audit";
import { parseEnabledModules, serializeEnabledModules, trialEndFrom } from "@/lib/platform/modules";
import { uniqueSlug } from "@/lib/platform/login-link";
import { onboardingSequences } from "@/lib/document-numbering";

export const dynamic = "force-dynamic";

/**
 * GET /api/superadmin/companies?q=
 * Every company on the platform with its usage stats. `q` matches name, GST,
 * city or email. No pagination yet: the platform has a handful of tenants and
 * stats are one groupBy per table regardless of count.
 */
export async function GET(request: NextRequest) {
  const guard = await requireSuperAdmin();
  if (!guard.ok) return guard.response;

  try {
    const q = request.nextUrl.searchParams.get("q")?.trim().slice(0, 100) ?? "";
    const companies = await prisma.companyMaster.findMany({
      where: {
        deletedAt: null,
        ...(q
          ? {
              OR: [
                { companyName: { contains: q } },
                { gstNo: { contains: q } },
                { regCity: { contains: q } },
                { email: { contains: q } },
              ],
            }
          : {}),
      },
      select: {
        id: true,
        companyName: true,
        companyType: true,
        regCity: true,
        regState: true,
        gstNo: true,
        email: true,
        companyLogoUrl: true,
        createdAt: true,
        status: true,
        trialEndsAt: true,
        maxUsers: true,
        enabledModules: true,
      },
      orderBy: { companyName: "asc" },
    });

    const stats = await getCompanyStats(companies.map((c) => c.id));
    return NextResponse.json({
      companies: companies.map(({ enabledModules, ...c }) => ({
        ...c,
        modules: parseEnabledModules(enabledModules),
        stats: stats.get(c.id) ?? emptyStats(),
      })),
    });
  } catch (error) {
    console.error("[superadmin] list companies failed:", error);
    return NextResponse.json({ error: "Failed to load companies" }, { status: 500 });
  }
}

/**
 * POST /api/superadmin/companies
 * Onboard a customer: creates the company and its first ADMIN user in one
 * transaction, so a failure never leaves a company nobody can log in to.
 */
export async function POST(request: NextRequest) {
  const guard = await requireSuperAdmin();
  if (!guard.ok) return guard.response;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }
  const parsed = createCompanySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: firstIssue(parsed.error) }, { status: 400 });
  }
  const { company, admin, plan } = parsed.data;

  try {
    const existing = await prisma.user.findUnique({ where: { email: admin.email }, select: { id: true } });
    if (existing) {
      return NextResponse.json({ error: "A user with this admin email already exists" }, { status: 409 });
    }

    const passwordHash = await bcrypt.hash(admin.password, 10);

    // Every onboarded company gets its own login link (/c/<slug>/login).
    const loginSlug = await uniqueSlug(company.companyName, async (slug) =>
      (await prisma.companyMaster.count({ where: { loginSlug: slug } })) > 0
    );

    const created = await prisma.$transaction(async (tx) => {
      // Every onboarded customer starts on a trial; the operator switches it
      // to ACTIVE once they pay.
      const newCompany = await tx.companyMaster.create({
        data: {
          ...company,
          status: "TRIAL",
          trialEndsAt: trialEndFrom(new Date()),
          maxUsers: plan.maxUsers,
          enabledModules: serializeEnabledModules(plan.modules),
          loginSlug,
          // Starts with an empty catalog of its own (src/lib/masters/catalog-scope.ts).
          ownCatalog: true,
        },
        select: { id: true, companyName: true, loginSlug: true },
      });
      // Its own document counters, so its numbering starts at 1 and never
      // draws from another company's series.
      await tx.documentSequence.createMany({ data: onboardingSequences(newCompany.id) });
      const newAdmin = await tx.user.create({
        data: {
          name: admin.name,
          email: admin.email,
          passwordHash,
          role: "ADMIN",
          companyId: newCompany.id,
          isActive: true,
        },
        select: { id: true, name: true, email: true },
      });
      return { company: newCompany, admin: newAdmin };
    });

    await createAuditLog({
      tableName: "CompanyMaster",
      recordId: created.company.id,
      action: "CREATE",
      newValue: `Onboarded by platform admin on a ${plan.maxUsers}-user trial; first admin ${created.admin.email}`,
      userId: guard.session.user.id,
      companyId: created.company.id,
    });

    return NextResponse.json(created, { status: 201 });
  } catch (error) {
    // Two requests racing on the same admin email or login link: the unique index wins.
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      if (String(error.meta?.target ?? "").includes("loginSlug")) {
        return NextResponse.json({ error: "That login link was just taken. Try again." }, { status: 409 });
      }
      return NextResponse.json({ error: "A user with this admin email already exists" }, { status: 409 });
    }
    console.error("[superadmin] create company failed:", error);
    return NextResponse.json({ error: "Failed to create company" }, { status: 500 });
  }
}
