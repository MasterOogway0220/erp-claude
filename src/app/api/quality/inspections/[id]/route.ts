import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { createAuditLog } from "@/lib/audit";
import { checkAccess, companyFilter } from "@/lib/rbac";
import { firstForeignRef, notFound, ownedWhere } from "@/lib/access/owned";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const { authorized, response, companyId } = await checkAccess("inspection", "read");
    if (!authorized) return response!;

    const inspection = await prisma.inspection.findFirst({
      where: { id, ...companyFilter(companyId) },
      include: {
        grnItem: {
          select: {
            id: true,
            heatNo: true,
            product: true,
            material: true,
            specification: true,
            sizeLabel: true,
            receivedQtyMtr: true,
            pieces: true,
            grn: {
              select: { id: true, grnNo: true, grnDate: true },
            },
          },
        },
        inventoryStock: {
          select: {
            id: true,
            heatNo: true,
            product: true,
            specification: true,
            sizeLabel: true,
            status: true,
            quantityMtr: true,
            pieces: true,
            make: true,
          },
        },
        inspector: {
          select: { id: true, name: true, email: true },
        },
        tpiAgency: {
          select: { id: true, name: true, code: true },
        },
        parameters: {
          orderBy: { id: "asc" },
        },
      },
    });

    if (!inspection) {
      return NextResponse.json(
        { error: "Inspection not found" },
        { status: 404 }
      );
    }

    return NextResponse.json({ inspection });
  } catch (error) {
    console.error("Error fetching inspection:", error);
    return NextResponse.json(
      { error: "Failed to fetch inspection" },
      { status: 500 }
    );
  }
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const { authorized, session, response, companyId } = await checkAccess("inspection", "write");
    if (!authorized) return response!;

    const body = await request.json();
    const { remarks, parameters, reportPath, tpiAgencyId, imagePaths, reportPaths, tpiSignOffPaths } = body;

    const existing = await prisma.inspection.findFirst({
      where: ownedWhere(id, companyId),
    });

    if (!existing) return notFound("Inspection");

    const bad = await firstForeignRef(companyId, [
      ["TPI agency", tpiAgencyId, (w) => prisma.inspectionAgencyMaster.count({ where: w })],
    ]);
    if (bad) return notFound(bad);

    const updateData: any = {};
    if (remarks !== undefined) updateData.remarks = remarks;
    if (reportPath !== undefined) updateData.reportPath = reportPath;
    if (tpiAgencyId !== undefined) updateData.tpiAgencyId = tpiAgencyId || null;
    if (imagePaths !== undefined) updateData.imagePaths = imagePaths;
    if (reportPaths !== undefined) updateData.reportPaths = reportPaths;
    if (tpiSignOffPaths !== undefined) updateData.tpiSignOffPaths = tpiSignOffPaths;

    // If parameters are provided, delete existing and recreate
    if (parameters && parameters.length > 0) {
      // Recompute overall result
      const paramResults = parameters.map((p: any) => p.result?.toUpperCase());
      let overallResult: "PASS" | "FAIL" | "HOLD" = "PASS";
      if (paramResults.some((r: string) => r === "FAIL")) {
        overallResult = "FAIL";
      } else if (paramResults.some((r: string) => r === "HOLD")) {
        overallResult = "HOLD";
      }
      updateData.overallResult = overallResult;

      // Mandatory attachment: inspection report required for PASS result
      const hasExistingReport = existing.reportPath || (Array.isArray(existing.reportPaths) && (existing.reportPaths as string[]).length > 0);
      const hasNewReport = reportPath || (Array.isArray(reportPaths) && reportPaths.length > 0);
      if (overallResult === "PASS" && !hasExistingReport && !hasNewReport) {
        return NextResponse.json(
          { error: "Inspection report attachment is mandatory for PASS result" },
          { status: 400 }
        );
      }

      await prisma.$transaction(async (tx) => {
        // Delete existing parameters
        await tx.inspectionParameter.deleteMany({
          where: { inspectionId: id },
        });

        // Update inspection with new data and parameters
        await tx.inspection.update({
          where: { id },
          data: {
            ...updateData,
            parameters: {
              create: parameters.map((p: any) => ({
                parameterName: p.parameterName,
                parameterType: p.parameterType || "PASS_FAIL",
                resultValue: p.resultValue || null,
                standardValue: p.standardValue || null,
                tolerance: p.tolerance || null,
                result: p.result || null,
                remarks: p.remarks || null,
              })),
            },
          },
        });

        // Update inventory stock status if linked
        // For PASS: leave as UNDER_INSPECTION — QC Release will formally accept
        // For FAIL/HOLD: transition immediately
        if (existing.inventoryStockId && overallResult !== "PASS") {
          const stockStatus = overallResult === "FAIL" ? "REJECTED" : "HOLD";

          await tx.inventoryStock.update({
            where: { id: existing.inventoryStockId },
            data: { status: stockStatus as any },
          });
        }
      });
    } else {
      // Only update remarks
      await prisma.inspection.update({
        where: { id },
        data: updateData,
      });
    }

    const updated = await prisma.inspection.findUnique({
      where: { id },
      include: {
        grnItem: {
          select: { id: true, heatNo: true, product: true, sizeLabel: true },
        },
        inventoryStock: {
          select: { id: true, heatNo: true, status: true },
        },
        inspector: { select: { id: true, name: true } },
        tpiAgency: { select: { id: true, name: true, code: true } },
        parameters: true,
      },
    });

    if (parameters && parameters.length > 0) {
      createAuditLog({
        userId: session.user.id,
        companyId,
        action: "UPDATE",
        tableName: "Inspection",
        recordId: id,
        fieldName: "overallResult",
        oldValue: existing.overallResult,
        newValue: updated?.overallResult || existing.overallResult,
      }).catch(console.error);
    }

    return NextResponse.json(updated);
  } catch (error) {
    console.error("Error updating inspection:", error);
    return NextResponse.json(
      { error: "Failed to update inspection" },
      { status: 500 }
    );
  }
}
