import { NextRequest, NextResponse } from "next/server";
import { checkAccess } from "@/lib/rbac";
import { createAuditLog } from "@/lib/audit";
import { ownedWhere, ownedRelation, notFound } from "@/lib/access/owned";
import { prisma } from "@/lib/prisma";
import { invalidateMasters } from "@/lib/cache/master-cache";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { authorized, response, companyId } = await checkAccess("masters", "read");
    if (!authorized) return response!;

    const { id } = await params;

    const materialCode = await prisma.materialCodeMaster.findFirst({
      where: ownedWhere(id, companyId),
    });

    if (!materialCode) {
      return NextResponse.json(
        { error: "Material code not found" },
        { status: 404 }
      );
    }

    return NextResponse.json(materialCode);
  } catch (error) {
    console.error("Error fetching material code:", error);
    return NextResponse.json(
      { error: "Failed to fetch material code" },
      { status: 500 }
    );
  }
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { authorized, session, response, companyId } = await checkAccess("masters", "write");
    if (!authorized) return response!;

    const { id } = await params;
    const body = await request.json();

    const owned = await prisma.materialCodeMaster.findFirst({ where: ownedWhere(id, companyId), select: { id: true } });
    if (!owned) return notFound("Material code");

    const materialCode = await prisma.materialCodeMaster.update({
      where: { id },
      data: {
        code: body.code ?? undefined,
        clientItemCode: body.clientItemCode ?? undefined,
        description: body.description ?? undefined,
        productType: body.productType ?? undefined,
        materialGrade: body.materialGrade ?? undefined,
        size: body.size ?? undefined,
        odSize: body.odSize ?? undefined,
        nbSize: body.nbSize ?? undefined,
        thickness: body.thickness ?? undefined,
        schedule: body.schedule ?? undefined,
        standard: body.standard ?? undefined,
        unit: body.unit ?? undefined,
        rate: body.rate !== undefined ? (body.rate ? parseFloat(body.rate) : null) : undefined,
      },
    });

    await createAuditLog({
      tableName: "MaterialCodeMaster",
      recordId: id,
      action: "UPDATE",
      userId: session.user?.id,
      companyId,
    });
invalidateMasters("material-codes");

    return NextResponse.json(materialCode);
  } catch (error: any) {
    if (error?.code === "P2002") {
      return NextResponse.json(
        { error: "Item code already exists" },
        { status: 400 }
      );
    }
    console.error("Error updating material code:", error);
    return NextResponse.json(
      { error: "Failed to update material code" },
      { status: 500 }
    );
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { authorized, session, response, companyId } = await checkAccess("masters", "delete");
    if (!authorized) return response!;

    const { id } = await params;

    const materialCode = await prisma.materialCodeMaster.findFirst({
      where: ownedWhere(id, companyId),
      select: {
        code: true,
        _count: { select: { quotationItems: true } },
      },
    });

    if (!materialCode) {
      return NextResponse.json({ error: "Material code not found" }, { status: 404 });
    }

    if (materialCode._count.quotationItems > 0) {
      await prisma.quotationItem.updateMany({
        where: { materialCodeId: id, quotation: ownedRelation(companyId) },
        data: { materialCodeId: null },
      });
    }

    await prisma.materialCodeMaster.delete({ where: { id } });

    await createAuditLog({
      tableName: "MaterialCodeMaster",
      recordId: id,
      action: "DELETE",
      userId: session.user?.id,
      companyId,
    });
invalidateMasters("material-codes");

    return NextResponse.json({
      message: "Material code deleted successfully",
    });
  } catch (error) {
    console.error("Error deleting material code:", error);
    return NextResponse.json(
      { error: "Failed to delete material code" },
      { status: 500 }
    );
  }
}
