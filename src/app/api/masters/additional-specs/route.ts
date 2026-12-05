import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { checkAccess } from "@/lib/rbac";
import { catalogScope, inCatalog } from "@/lib/masters/catalog-scope";

export async function GET(request: NextRequest) {
  try {
    const { authorized, response, companyId } = await checkAccess("masters", "read");
    if (!authorized) return response!;

    const { searchParams } = new URL(request.url);
    const product = searchParams.get("product") || "";

    // The shared catalog or the company's own (src/lib/masters/catalog-scope.ts).
    const scope = await catalogScope(companyId);
    const where: any = { isActive: true };
    if (product) where.product = product;

    const specs = await prisma.additionalSpecOption.findMany({
      where: inCatalog(scope, where),
      orderBy: [{ product: "asc" }, { specName: "asc" }],
    });

    return NextResponse.json({ specs });
  } catch (error) {
    console.error("Error fetching additional specs:", error);
    return NextResponse.json({ error: "Failed to fetch additional specs" }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const { authorized, response, companyId } = await checkAccess("masters", "write");
    if (!authorized) return response!;

    const body = await request.json();
    const { product, specName } = body;

    if (!specName) {
      return NextResponse.json({ error: "Spec name is required" }, { status: 400 });
    }

    // Unique within a catalog; the shared catalog is checked here as the old
    // global index did.
    const scope = await catalogScope(companyId);
    if (await prisma.additionalSpecOption.count({ where: inCatalog(scope, { product: product || "ALL", specName }) })) {
      return NextResponse.json({ error: "This additional spec already exists for this product" }, { status: 400 });
    }

    const spec = await prisma.additionalSpecOption.create({
      data: { product: product || "ALL", specName, companyId },
    });

    return NextResponse.json(spec, { status: 201 });
  } catch (error: any) {
    if (error?.code === "P2002") {
      return NextResponse.json({ error: "This additional spec already exists for this product" }, { status: 400 });
    }
    console.error("Error creating additional spec:", error);
    return NextResponse.json({ error: "Failed to create additional spec" }, { status: 500 });
  }
}
