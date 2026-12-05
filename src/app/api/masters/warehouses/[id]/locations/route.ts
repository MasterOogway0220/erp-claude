import { NextRequest, NextResponse } from "next/server";
import { checkAccess, companyFilter } from "@/lib/rbac";
import { createAuditLog } from "@/lib/audit";
import { prisma } from "@/lib/prisma";
import { invalidateMasters } from "@/lib/cache/master-cache";
import { generateLocationTag } from "@/lib/location-tag";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const { authorized, response, companyId } = await checkAccess("masters", "read");
    if (!authorized) return response!;

    const locations = await prisma.warehouseLocation.findMany({
      where: { warehouseId: id, warehouse: { ...companyFilter(companyId) } },
      include: {
        _count: { select: { inventoryStocks: true } },
      },
      orderBy: [{ zone: "asc" }, { rack: "asc" }],
    });

    return NextResponse.json({ locations });
  } catch (error) {
    console.error("Error fetching locations:", error);
    return NextResponse.json({ error: "Failed to fetch locations" }, { status: 500 });
  }
}

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const { authorized, session, response, companyId } = await checkAccess("masters", "write");
    if (!authorized) return response!;

    const body = await request.json();
    const { zone, rack, bay, shelf, locationType, capacity, preservationMethod, storageConditions } = body;

    const warehouse = await prisma.warehouseMaster.findFirst({ where: { id, ...companyFilter(companyId) } });
    if (!warehouse) {
      return NextResponse.json({ error: "Warehouse not found" }, { status: 404 });
    }

    // Generate location tag
    const locationTag = generateLocationTag(warehouse.code, zone, rack, bay, shelf);

    // Check uniqueness
    const existing = await prisma.warehouseLocation.findUnique({ where: { locationTag } });
    if (existing) {
      return NextResponse.json(
        { error: `Location tag "${locationTag}" already exists` },
        { status: 409 }
      );
    }

    const location = await prisma.warehouseLocation.create({
      data: {
        warehouseId: id,
        zone: zone || null,
        rack: rack || null,
        bay: bay || null,
        shelf: shelf || null,
        locationType: locationType || "GENERAL",
        capacity: capacity || null,
        locationTag,
        preservationMethod: preservationMethod || null,
        storageConditions: storageConditions || null,
      },
    });

    await createAuditLog({
      tableName: "WarehouseLocation",
      recordId: location.id,
      action: "CREATE",
      userId: session.user?.id,
      companyId,
    });
invalidateMasters("warehouses");

    return NextResponse.json(location, { status: 201 });
  } catch (error) {
    console.error("Error creating location:", error);
    return NextResponse.json({ error: "Failed to create location" }, { status: 500 });
  }
}
