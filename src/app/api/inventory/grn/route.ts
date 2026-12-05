import { NextRequest, NextResponse } from "next/server";
import { takeFrom } from "@/lib/pagination";
import { prisma } from "@/lib/prisma";
import { createAuditLog } from "@/lib/audit";
import { generateDocumentNumber } from "@/lib/document-numbering";
import { checkAccess, companyFilter } from "@/lib/rbac";
import { validateTraceability } from "@/lib/validators/business-rules";
import { firstForeignRef, notFound, ownedRelation, ownedWhere } from "@/lib/access/owned";

export async function GET(request: NextRequest) {
  try {
    const { authorized, session, response, companyId } = await checkAccess("grn", "read");
    if (!authorized) return response!;

    const { searchParams } = new URL(request.url);
    const search = searchParams.get("search") || "";

    const where: any = { ...companyFilter(companyId) };

    if (search) {
      where.OR = [
        { grnNo: { contains: search } },
        { vendor: { name: { contains: search } } },
        { purchaseOrder: { poNo: { contains: search } } },
      ];
    }

    const grns = await prisma.goodsReceiptNote.findMany({
      take: takeFrom(request.nextUrl.searchParams),
      where,
      include: {
        purchaseOrder: {
          select: { id: true, poNo: true, status: true },
        },
        vendor: {
          select: { id: true, name: true },
        },
        receivedBy: {
          select: { id: true, name: true },
        },
        items: {
          select: {
            id: true,
            heatNo: true,
            product: true,
            sizeLabel: true,
            receivedQtyMtr: true,
            pieces: true,
          },
        },
      },
      orderBy: { grnDate: "desc" },
    });

    return NextResponse.json({ grns });
  } catch (error) {
    console.error("Error fetching GRNs:", error);
    return NextResponse.json(
      { error: "Failed to fetch GRNs" },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const { authorized, session, response, companyId } = await checkAccess("grn", "write");
    if (!authorized) return response!;

    const body = await request.json();
    const { poId, vendorId, remarks, challanNo, challanDate, vehicleNo, transporterName, items } = body;

    if (!poId) {
      return NextResponse.json(
        { error: "Purchase Order is required" },
        { status: 400 }
      );
    }

    // The PO, vendor and every warehouse location must be the caller's
    // company's, checked before anything reads the PO's state.
    const bad = await firstForeignRef(companyId, [
      ["Purchase Order", poId, (w) => prisma.purchaseOrder.count({ where: w })],
      ["Vendor", vendorId, (w) => prisma.vendorMaster.count({ where: w })],
    ]);
    if (bad) return notFound(bad);
    const locationIds = [...new Set(
      (Array.isArray(items) ? items : [])
        .map((it: any) => it?.warehouseLocationId)
        .filter((x: unknown): x is string => typeof x === "string" && x !== "")
    )];
    if (locationIds.length > 0) {
      const ownLocations = await prisma.warehouseLocation.count({
        where: { id: { in: locationIds }, warehouse: ownedRelation(companyId) },
      });
      if (ownLocations !== locationIds.length) return notFound("Warehouse location");
    }

    // Traceability enforcement: GRN must link to valid PO
    const traceability = await validateTraceability("GRN", { poId });
    if (!traceability.isValid) {
      return NextResponse.json({ error: traceability.errors.join(". ") }, { status: 400 });
    }

    if (!items || items.length === 0) {
      return NextResponse.json(
        { error: "At least one item is required" },
        { status: 400 }
      );
    }

    // Validate heat numbers are provided for all items
    for (let i = 0; i < items.length; i++) {
      if (!items[i].heatNo || items[i].heatNo.trim() === "") {
        return NextResponse.json(
          { error: `Heat Number is mandatory for item ${i + 1}` },
          { status: 400 }
        );
      }
    }

    const po = await prisma.purchaseOrder.findFirst({
      where: ownedWhere(poId, companyId),
      include: { items: true },
    });

    if (!po) return notFound("Purchase Order");

    const grnNo = await generateDocumentNumber("GRN", companyId);

    const grn = await prisma.$transaction(async (tx) => {
      // Lock the PO row so receipts against it are checked one at a time.
      await tx.$queryRaw`SELECT id FROM PurchaseOrder WHERE id = ${poId} FOR UPDATE`;

      // Check for excess receipt
      const existingGrns = await tx.goodsReceiptNote.findMany({
        where: { poId },
        include: { items: { select: { receivedQtyMtr: true } } },
      });
      const previouslyReceived = existingGrns.reduce(
        (sum, grn) => sum + grn.items.reduce((s, item) => s + Number(item.receivedQtyMtr), 0), 0
      );
      const currentReceiving = items.reduce(
        (sum: number, item: any) => sum + (parseFloat(item.receivedQtyMtr) || 0), 0
      );
      const totalPOQty = po.items.reduce((sum, item) => sum + Number(item.quantity), 0);
      if (previouslyReceived + currentReceiving > totalPOQty * 1.1) {
        // Allow up to 10% excess, flag warning beyond that
        console.warn(`Excess receipt detected for PO ${po.poNo}: Total received ${previouslyReceived + currentReceiving} vs PO qty ${totalPOQty}`);
      }

      const createdGrn = await tx.goodsReceiptNote.create({
        data: {
          companyId,
          grnNo,
          poId,
          vendorId: vendorId || po.vendorId,
          receivedById: session.user.id,
          remarks: remarks || null,
          challanNo: challanNo || null,
          challanDate: challanDate ? new Date(challanDate) : null,
          vehicleNo: vehicleNo || null,
          transporterName: transporterName || null,
          items: {
            create: items.map((item: any, index: number) => ({
              sNo: index + 1,
              product: item.product || null,
              material: item.material || null,
              specification: item.specification || null,
              additionalSpec: item.additionalSpec || null,
              dimensionStd: item.dimensionStd || null,
              sizeLabel: item.sizeLabel || null,
              ends: item.ends || null,
              length: item.length || null,
              heatNo: item.heatNo || null,
              make: item.make || null,
              receivedQtyMtr: parseFloat(item.receivedQtyMtr) || 0,
              pieces: parseInt(item.pieces) || 0,
              mtcNo: item.mtcNo || null,
              mtcDate: item.mtcDate ? new Date(item.mtcDate) : null,
              mtcType: item.mtcType || null,
              tpiAgency: item.tpiAgency || null,
            })),
          },
        },
        include: {
          items: true,
        },
      });

      // Create inventory stock entries for each GRN item
      // Build a map of grnItem index -> warehouseLocationId from the request items
      const warehouseLocationMap = new Map<number, string>();
      items.forEach((item: any, index: number) => {
        if (item.warehouseLocationId) {
          warehouseLocationMap.set(index, item.warehouseLocationId);
        }
      });

      for (let i = 0; i < createdGrn.items.length; i++) {
        const grnItem = createdGrn.items[i];
        const warehouseLocationId = warehouseLocationMap.get(i) || null;
        await tx.inventoryStock.create({
          data: {
            companyId,
            form: grnItem.product,
            product: grnItem.product,
            specification: grnItem.specification,
            additionalSpec: grnItem.additionalSpec,
            dimensionStd: grnItem.dimensionStd,
            sizeLabel: grnItem.sizeLabel,
            ends: grnItem.ends,
            length: grnItem.length,
            heatNo: grnItem.heatNo,
            make: grnItem.make,
            quantityMtr: grnItem.receivedQtyMtr,
            pieces: grnItem.pieces,
            mtcNo: grnItem.mtcNo,
            mtcDate: grnItem.mtcDate,
            mtcType: grnItem.mtcType === "MTC_3_1" ? "MTC_3_1" : grnItem.mtcType === "MTC_3_2" ? "MTC_3_2" : null,
            tpiAgency: grnItem.tpiAgency,
            status: "UNDER_INSPECTION",
            grnItemId: grnItem.id,
            warehouseLocationId,
          },
        });
      }

      // Update PO status
      const allGrns = await tx.goodsReceiptNote.findMany({
        where: { poId },
        include: { items: { select: { receivedQtyMtr: true } } },
      });

      const totalReceivedQty = allGrns.reduce(
        (sum, grn) =>
          sum +
          grn.items.reduce(
            (itemSum, item) => itemSum + Number(item.receivedQtyMtr),
            0
          ),
        0
      );

      const newPOStatus =
        totalReceivedQty >= totalPOQty ? "FULLY_RECEIVED" : "PARTIALLY_RECEIVED";

      await tx.purchaseOrder.update({
        where: { id: poId },
        data: { status: newPOStatus },
      });

      return createdGrn;
    });

    const fullGrn = await prisma.goodsReceiptNote.findUnique({
      where: { id: grn.id },
      include: {
        purchaseOrder: { select: { poNo: true } },
        vendor: { select: { name: true } },
        receivedBy: { select: { name: true } },
        items: true,
      },
    });

    createAuditLog({
      userId: session.user.id,
      companyId,
      action: "CREATE",
      tableName: "GoodsReceiptNote",
      recordId: grn.id,
      newValue: JSON.stringify({ grnNo }),
    }).catch(console.error);

    return NextResponse.json(fullGrn, { status: 201 });
  } catch (error) {
    console.error("Error creating GRN:", error);
    return NextResponse.json(
      { error: "Failed to create GRN" },
      { status: 500 }
    );
  }
}
