import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { invalidateMasters } from "@/lib/cache/master-cache";
import { checkAccess, companyFilter } from "@/lib/rbac";
import { createAuditLog } from "@/lib/audit";

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const { authorized, session, response, companyId } = await checkAccess("masters", "write");
    if (!authorized) return response!;

    const body = await request.json();

    if (body.name !== undefined && !body.name) {
      return NextResponse.json({ error: "Name is required" }, { status: 400 });
    }

    const existing = await prisma.inspectionAgencyMaster.findUnique({ where: { id, ...companyFilter(companyId) } });
    if (!existing) {
      return NextResponse.json({ error: "Inspection agency not found" }, { status: 404 });
    }

    const updated = await prisma.inspectionAgencyMaster.update({
      where: { id, ...companyFilter(companyId) },
      data: {
        code: body.code ?? undefined,
        name: body.name ?? undefined,
        contactPerson: body.contactPerson !== undefined ? (body.contactPerson || null) : undefined,
        phone: body.phone !== undefined ? (body.phone || null) : undefined,
        email: body.email !== undefined ? (body.email || null) : undefined,
        address: body.address !== undefined ? (body.address || null) : undefined,
        accreditationDetails: body.accreditationDetails !== undefined ? (body.accreditationDetails || null) : undefined,
        approvedStatus: body.approvedStatus ?? undefined,
        isActive: body.isActive ?? undefined,
      },
    });

    createAuditLog({ userId: session.user.id, action: "UPDATE", tableName: "InspectionAgencyMaster", recordId: id, oldValue: existing.name, newValue: updated.name, companyId }).catch(console.error);

    invalidateMasters("inspection-agencies");
    return NextResponse.json(updated);
  } catch (error: any) {
    if (error?.code === "P2002") {
      return NextResponse.json({ error: "Agency code already exists" }, { status: 400 });
    }
    console.error("Error updating inspection agency:", error);
    return NextResponse.json({ error: "Failed to update inspection agency" }, { status: 500 });
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const { authorized, session, response, companyId } = await checkAccess("masters", "delete");
    if (!authorized) return response!;

    const existing = await prisma.inspectionAgencyMaster.findUnique({
      where: { id, ...companyFilter(companyId) },
      select: {
        name: true,
        _count: {
          select: {
            inspections: true,
            inspectionOffers: true,
            labLetters: true,
            qualityRequirements: true,
            salesOrdersQap: true,
            labTestingItems: true,
          },
        },
      },
    });
    if (!existing) {
      return NextResponse.json({ error: "Inspection agency not found" }, { status: 404 });
    }
    // Relations are optional, so Prisma's default onDelete is SetNull: deleting would silently blank the agency on past records.
    if (Object.values(existing._count).some((n) => n > 0)) {
      return NextResponse.json(
        { error: "Cannot delete: this agency is used on inspections, orders or lab letters. Mark it inactive instead." },
        { status: 400 }
      );
    }

    await prisma.inspectionAgencyMaster.delete({ where: { id, ...companyFilter(companyId) } });

    createAuditLog({ userId: session.user.id, action: "DELETE", tableName: "InspectionAgencyMaster", recordId: id, oldValue: existing.name, companyId }).catch(console.error);

    invalidateMasters("inspection-agencies");
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Error deleting inspection agency:", error);
    return NextResponse.json({ error: "Failed to delete inspection agency" }, { status: 500 });
  }
}
