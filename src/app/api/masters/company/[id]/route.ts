import { NextRequest, NextResponse } from "next/server";
import { checkAccess } from "@/lib/rbac";
import { createAuditLog } from "@/lib/audit";
import { prisma } from "@/lib/prisma";
import { isHexColor } from "@/lib/platform/modules";

/**
 * A company record is readable and editable only by its own users; the
 * platform operator (SUPER_ADMIN) may act on any. Before this, any signed-in
 * user could read, edit or delete another customer's company by id.
 * Answers 404, not 403, so ids of other customers are not confirmed.
 */
function ownsCompany(session: { user?: { role?: string } } | null, activeCompanyId: string | null | undefined, id: string): boolean {
  return session?.user?.role === "SUPER_ADMIN" || (!!activeCompanyId && activeCompanyId === id);
}

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { authorized, response, session, companyId } = await checkAccess("admin", "read");
    if (!authorized) return response!;

    const { id } = await params;
    if (!ownsCompany(session, companyId, id)) {
      return NextResponse.json({ error: "Company not found" }, { status: 404 });
    }
    const company = await prisma.companyMaster.findUnique({
      where: { id },
      include: {
        _count: { select: { users: true, employees: true } },
      },
    });

    if (!company) {
      return NextResponse.json({ error: "Company not found" }, { status: 404 });
    }

    return NextResponse.json({ company });
  } catch (error) {
    console.error("Error fetching company:", error);
    return NextResponse.json({ error: "Failed to fetch company" }, { status: 500 });
  }
}

export async function PATCH(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { authorized, session, response, companyId } = await checkAccess("admin", "write");
    if (!authorized) return response!;

    const { id } = await params;
    if (!ownsCompany(session, companyId, id)) {
      return NextResponse.json({ error: "Company not found" }, { status: 404 });
    }
    const body = await request.json();

    // Brand colour, chosen by the company itself: "#rrggbb", or empty to go
    // back to the product default.
    if (body.brandColor !== undefined && body.brandColor !== "" && body.brandColor !== null && !isHexColor(body.brandColor)) {
      return NextResponse.json({ error: "Brand colour must be a hex colour like #1d4ed8" }, { status: 400 });
    }

    const existing = await prisma.companyMaster.findUnique({ where: { id } });

    if (!existing) {
      return NextResponse.json({ error: "Company not found" }, { status: 404 });
    }

    const company = await prisma.companyMaster.update({
      where: { id },
      data: {
        companyName: body.companyName ?? existing.companyName,
        companyType: body.companyType ?? existing.companyType,
        regAddressLine1: body.regAddressLine1 ?? existing.regAddressLine1,
        regAddressLine2: body.regAddressLine2 ?? existing.regAddressLine2,
        regCity: body.regCity ?? existing.regCity,
        regPincode: body.regPincode ?? existing.regPincode,
        regState: body.regState ?? existing.regState,
        regCountry: body.regCountry ?? existing.regCountry,
        whAddressLine1: body.whAddressLine1 ?? existing.whAddressLine1,
        whAddressLine2: body.whAddressLine2 ?? existing.whAddressLine2,
        whCity: body.whCity ?? existing.whCity,
        whPincode: body.whPincode ?? existing.whPincode,
        whState: body.whState ?? existing.whState,
        whCountry: body.whCountry ?? existing.whCountry,
        panNo: body.panNo ?? existing.panNo,
        tanNo: body.tanNo ?? existing.tanNo,
        gstNo: body.gstNo ?? existing.gstNo,
        cinNo: body.cinNo ?? existing.cinNo,
        telephoneNo: body.telephoneNo ?? existing.telephoneNo,
        email: body.email ?? existing.email,
        website: body.website ?? existing.website,
        companyLogoUrl: body.companyLogoUrl ?? existing.companyLogoUrl,
        brandColor: body.brandColor !== undefined ? body.brandColor || null : existing.brandColor,
        fyStartMonth: body.fyStartMonth ?? existing.fyStartMonth,
        fyStartDate: body.fyStartDate !== undefined ? (body.fyStartDate ? new Date(body.fyStartDate) : null) : existing.fyStartDate,
        fyEndDate: body.fyEndDate !== undefined ? (body.fyEndDate ? new Date(body.fyEndDate) : null) : existing.fyEndDate,
      },
    });

    await createAuditLog({
      tableName: "CompanyMaster",
      recordId: id,
      action: "UPDATE",
      userId: session.user?.id,
      companyId,
    });

    return NextResponse.json(company);
  } catch (error) {
    console.error("Error updating company:", error);
    return NextResponse.json({ error: "Failed to update company" }, { status: 500 });
  }
}

export async function DELETE(_request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { authorized, session, response, companyId } = await checkAccess("admin", "delete");
    if (!authorized) return response!;

    const { id } = await params;
    // Removing a customer is a platform action: companies cannot delete
    // themselves, only the super admin can (decided 2026-12-05).
    if (session.user?.role !== "SUPER_ADMIN") {
      return NextResponse.json({ error: "Only the platform administrator can delete a company" }, { status: 403 });
    }
    if (!ownsCompany(session, companyId, id)) {
      return NextResponse.json({ error: "Company not found" }, { status: 404 });
    }

    // Check for linked data before deleting
    const company = await prisma.companyMaster.findUnique({
      where: { id },
      include: {
        _count: { select: { users: true, employees: true, quotations: true, salesOrders: true } },
      },
    });

    if (!company) {
      return NextResponse.json({ error: "Company not found" }, { status: 404 });
    }

    const totalLinked = company._count.users + company._count.employees +
      company._count.quotations + company._count.salesOrders;

    if (totalLinked > 0) {
      return NextResponse.json({
        error: `Cannot delete "${company.companyName}". It has ${company._count.users} users, ${company._count.employees} employees, ${company._count.quotations} quotations linked.`,
      }, { status: 400 });
    }

    await prisma.companyMaster.delete({ where: { id } });

    await createAuditLog({
      tableName: "CompanyMaster",
      recordId: id,
      action: "DELETE",
      userId: session.user?.id,
      companyId,
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Error deleting company:", error);
    return NextResponse.json({ error: "Failed to delete company" }, { status: 500 });
  }
}
