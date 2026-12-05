import { NextRequest, NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { requireSuperAdmin } from "@/lib/platform/guard";
import { createAuditLog } from "@/lib/audit";
import { isValidDomain, isValidSlug, normalizeDomain, uniqueSlug } from "@/lib/platform/login-link";

export const dynamic = "force-dynamic";

type Params = { params: Promise<{ id: string }> };

/**
 * PATCH /api/superadmin/companies/:id/access
 * Body: { loginSlug?: string | null | "generate", customDomain?: string | null }
 *
 * Sets a company's own login link (/c/<loginSlug>/login) and optional custom
 * domain. "generate" makes a link from the company name. A custom domain needs
 * a login link, since the domain's page signs in through it. Removing the link
 * also removes the domain. Users already signed in are not affected; the link
 * only governs new sign-ins made through it.
 */
export async function PATCH(request: NextRequest, { params }: Params) {
  const guard = await requireSuperAdmin();
  if (!guard.ok) return guard.response;

  const { id } = await params;
  let body: { loginSlug?: unknown; customDomain?: unknown };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }
  if (body === null || typeof body !== "object" || (body.loginSlug === undefined && body.customDomain === undefined)) {
    return NextResponse.json({ error: "Nothing to change" }, { status: 400 });
  }

  try {
    const current = await prisma.companyMaster.findFirst({
      where: { id, deletedAt: null },
      select: { id: true, companyName: true, loginSlug: true, customDomain: true },
    });
    if (!current) return NextResponse.json({ error: "Company not found" }, { status: 404 });

    let loginSlug = current.loginSlug;
    if (body.loginSlug !== undefined) {
      if (body.loginSlug === null || body.loginSlug === "") {
        loginSlug = null;
      } else if (body.loginSlug === "generate") {
        loginSlug = await uniqueSlug(current.companyName, async (slug) =>
          (await prisma.companyMaster.count({ where: { loginSlug: slug, NOT: { id } } })) > 0
        );
      } else if (typeof body.loginSlug === "string" && isValidSlug(body.loginSlug.trim().toLowerCase())) {
        loginSlug = body.loginSlug.trim().toLowerCase();
      } else {
        return NextResponse.json(
          { error: "Login link: 3 to 60 lower-case letters, digits and single hyphens, not a reserved word" },
          { status: 400 }
        );
      }
    }

    let customDomain = current.customDomain;
    if (body.customDomain !== undefined) {
      const d = typeof body.customDomain === "string" ? normalizeDomain(body.customDomain) : null;
      if (body.customDomain !== null && typeof body.customDomain !== "string") {
        return NextResponse.json({ error: "Invalid custom domain" }, { status: 400 });
      }
      if (d !== null && !isValidDomain(d)) {
        return NextResponse.json({ error: "Custom domain must look like erp.company.com" }, { status: 400 });
      }
      customDomain = d;
    }
    if (!loginSlug) customDomain = null;

    await prisma.companyMaster.update({ where: { id }, data: { loginSlug, customDomain } });
    await createAuditLog({
      tableName: "CompanyMaster",
      recordId: id,
      action: "UPDATE",
      fieldName: "loginAccess",
      oldValue: JSON.stringify({ loginSlug: current.loginSlug, customDomain: current.customDomain }),
      newValue: JSON.stringify({ loginSlug, customDomain }),
      userId: guard.session.user.id,
      companyId: id,
    });
    return NextResponse.json({ loginSlug, customDomain });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      return NextResponse.json({ error: "That login link or domain is already used by another company" }, { status: 409 });
    }
    console.error("[superadmin] update access failed:", error);
    return NextResponse.json({ error: "Failed to update login access" }, { status: 500 });
  }
}
