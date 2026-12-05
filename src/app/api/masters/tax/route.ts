import { NextRequest, NextResponse } from "next/server";
import { checkAccess } from "@/lib/rbac";
import { catalogScope, inCatalog } from "@/lib/masters/catalog-scope";
import { cachedMasterRead } from "@/lib/cache/master-cache";
import { createAuditLog } from "@/lib/audit";
import { prisma } from "@/lib/prisma";
import { invalidateMasters } from "@/lib/cache/master-cache";

export async function GET() {
  try {
    const { authorized, response, companyId } = await checkAccess("masters", "read");
    if (!authorized) return response!;

    // Shared-catalog companies (NPipe) share one cache entry, as before; a
    // company with its own catalog has its own (src/lib/masters/catalog-scope.ts).
    const scope = await catalogScope(companyId);
    const taxRates = await cachedMasterRead({
      tag: "tax-rates",
      companyId: scope.cacheKey,
      read: () =>
        prisma.taxMaster.findMany({
          where: inCatalog(scope, { isActive: true }),
          orderBy: { name: "asc" },
        }),
    });

    return NextResponse.json({ taxRates });
  } catch (error) {
    console.error("Error fetching tax rates:", error);
    return NextResponse.json(
      { error: "Failed to fetch tax rates" },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const { authorized, session, response, companyId } = await checkAccess("masters", "write");
    if (!authorized) return response!;
    const scope = await catalogScope(companyId);

    const body = await request.json();

    if (!body.name || body.percentage === undefined) {
      return NextResponse.json(
        { error: "Name and percentage are required" },
        { status: 400 }
      );
    }

    const taxRate = await prisma.taxMaster.create({
      data: {
        companyId: scope.own ? scope.companyId : null,
        code: body.code || null,
        name: body.name,
        percentage: body.percentage,
        taxType: body.taxType || null,
        hsnCode: body.hsnCode || null,
        effectiveFrom: body.effectiveFrom ? new Date(body.effectiveFrom) : null,
        effectiveTo: body.effectiveTo ? new Date(body.effectiveTo) : null,
        isActive: body.isActive ?? true,
      },
    });

    await createAuditLog({
      tableName: "TaxMaster",
      recordId: taxRate.id,
      action: "CREATE",
      userId: session.user?.id,
    });
invalidateMasters("tax-rates");

    return NextResponse.json(taxRate, { status: 201 });
  } catch (error: any) {
    if (error?.code === "P2002") {
      return NextResponse.json(
        { error: "Tax code already exists" },
        { status: 400 }
      );
    }
    console.error("Error creating tax rate:", error);
    return NextResponse.json(
      { error: "Failed to create tax rate" },
      { status: 500 }
    );
  }
}
