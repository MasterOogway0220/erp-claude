import { NextRequest, NextResponse } from "next/server";
import { takeFrom } from "@/lib/pagination";
import { prisma } from "@/lib/prisma";
import { createAuditLog } from "@/lib/audit";
import { generateDocumentNumber } from "@/lib/document-numbering";
import { checkAccess, companyFilter } from "@/lib/rbac";
import { firstForeignRef, notFound, ownedRelation, ownedWhere } from "@/lib/access/owned";

export async function GET(request: NextRequest) {
  try {
    const { authorized, session, response, companyId } = await checkAccess("dispatchNote", "read");
    if (!authorized) return response!;

    const { searchParams } = new URL(request.url);
    const search = searchParams.get("search") || "";

    const where: any = { ...companyFilter(companyId) };

    if (search) {
      where.OR = [
        { dnNo: { contains: search } },
        { salesOrder: { soNo: { contains: search } } },
        { salesOrder: { customer: { name: { contains: search } } } },
        { packingList: { items: { some: { heatNo: { contains: search } } } } },
      ];
    }

    const dispatchNotes = await prisma.dispatchNote.findMany({
      take: takeFrom(request.nextUrl.searchParams),
      where,
      include: {
        packingList: {
          select: {
            id: true,
            plNo: true,
            plDate: true,
            items: {
              select: { heatNo: true },
            },
          },
        },
        salesOrder: {
          select: {
            id: true,
            soNo: true,
            status: true,
            customer: {
              select: { id: true, name: true },
            },
          },
        },
        dispatchAddress: {
          select: {
            id: true,
            label: true,
            companyName: true,
            addressLine1: true,
            city: true,
            state: true,
            pincode: true,
            contactPerson: true,
            contactNumber: true,
            gstNo: true,
          },
        },
        transporter: {
          select: {
            id: true,
            name: true,
          },
        },
        invoices: {
          select: {
            id: true,
            invoiceNo: true,
            invoiceDate: true,
            totalAmount: true,
            status: true,
          },
        },
      },
      orderBy: { dispatchDate: "desc" },
    });

    return NextResponse.json({ dispatchNotes });
  } catch (error) {
    console.error("Error fetching dispatch notes:", error);
    return NextResponse.json(
      { error: "Failed to fetch dispatch notes" },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const { authorized, session, response, companyId } = await checkAccess("dispatchNote", "write");
    if (!authorized) return response!;

    const body = await request.json();
    const {
      packingListId,
      salesOrderId,
      warehouseId,
      dispatchAddressId,
      vehicleNo,
      lrNo,
      lrDate,
      transporterId,
      destination,
      ewayBillNo,
      remarks,
    } = body;

    if (!packingListId) {
      return NextResponse.json(
        { error: "Packing List is required" },
        { status: 400 }
      );
    }

    if (!salesOrderId) {
      return NextResponse.json(
        { error: "Sales Order is required" },
        { status: 400 }
      );
    }

    const bad = await firstForeignRef(companyId, [
      ["Warehouse", warehouseId, (w) => prisma.warehouseMaster.count({ where: w })],
    ]);
    if (bad) return notFound(bad);
    // Dispatch addresses have no companyId; they belong through their customer.
    if (dispatchAddressId) {
      const address = await prisma.customerDispatchAddress.count({
        where: { id: dispatchAddressId, customer: ownedRelation(companyId) },
      });
      if (address === 0) return notFound("Dispatch address");
    }

    // Verify packing list exists and load its items with quantity data
    const packingList = await prisma.packingList.findFirst({
      where: ownedWhere(packingListId, companyId),
      include: {
        items: {
          select: {
            inventoryStockId: true,
            quantityMtr: true,
            pieces: true,
          },
        },
      },
    });

    if (!packingList) return notFound("Packing List");

    // Verify sales order exists
    const salesOrder = await prisma.salesOrder.findFirst({
      where: ownedWhere(salesOrderId, companyId),
      include: {
        items: {
          include: {
            stockReservations: {
              where: { status: "RESERVED" },
            },
          },
        },
      },
    });

    if (!salesOrder) return notFound("Sales Order");

    const dnNo = await generateDocumentNumber("DISPATCH_NOTE", companyId);

    const inventoryStockIds = packingList.items.map(
      (item) => item.inventoryStockId
    );

    const dispatchNote = await prisma.$transaction(async (tx) => {
      // 1. Create the dispatch note
      const createdDN = await tx.dispatchNote.create({
        data: {
          dnNo,
          packingListId,
          ...(companyId && { companyId }),
          salesOrderId,
          warehouseId: warehouseId || null,
          dispatchAddressId: dispatchAddressId || null,
          vehicleNo: vehicleNo || null,
          lrNo: lrNo || null,
          lrDate: lrDate ? new Date(lrDate) : null,
          transporterId: transporterId || null,
          destination: destination || null,
          ewayBillNo: ewayBillNo || null,
          remarks: remarks || null,
        },
      });

      // 2. Update inventory stock status (quantity was already decremented during reservation)
      for (const plItem of packingList.items) {
        const stock = await tx.inventoryStock.findFirst({
          where: ownedWhere(plItem.inventoryStockId, companyId),
          select: { quantityMtr: true, pieces: true },
        });
        if (!stock) continue;

        if (Number(stock.quantityMtr) <= 0) {
          // Fully reserved/dispatched - mark as DISPATCHED and clear reservation link
          await tx.inventoryStock.update({
            where: { id: plItem.inventoryStockId },
            data: {
              quantityMtr: 0,
              pieces: 0,
              status: "DISPATCHED",
              reservedForSO: null,
            },
          });
        } else {
          // Partially used - keep remaining stock as ACCEPTED for future orders
          await tx.inventoryStock.update({
            where: { id: plItem.inventoryStockId },
            data: {
              status: "ACCEPTED",
              reservedForSO: null,
            },
          });
        }
      }

      // 2b. Update qtyDispatched on SO items
      for (const plItem of packingList.items) {
        // Find which SO item this stock was reserved against
        const reservation = await tx.stockReservation.findFirst({
          where: {
            inventoryStockId: plItem.inventoryStockId,
            salesOrderItem: { salesOrderId },
          },
          select: { salesOrderItemId: true, reservedQtyMtr: true },
        });
        if (reservation) {
          await tx.salesOrderItem.update({
            where: { id: reservation.salesOrderItemId },
            data: {
              qtyDispatched: {
                increment: Number(plItem.quantityMtr || reservation.reservedQtyMtr),
              },
            },
          });
        }
      }

      // 3. Update all related stock reservations to DISPATCHED
      await tx.stockReservation.updateMany({
        where: {
          inventoryStockId: { in: inventoryStockIds },
          status: "RESERVED",
        },
        data: {
          status: "DISPATCHED",
        },
      });

      // 4. Determine and update sales order + item statuses
      const soItems = await tx.salesOrderItem.findMany({
        where: { salesOrderId },
        include: {
          stockReservations: true,
        },
      });

      // Update item-level status based on dispatched quantity
      for (const item of soItems) {
        const dispatched = Number(item.qtyDispatched);
        const ordered = Number(item.quantity);
        const itemStatus =
          dispatched >= ordered
            ? "FULLY_DISPATCHED"
            : dispatched > 0
              ? "PARTIALLY_DISPATCHED"
              : "OPEN";
        await tx.salesOrderItem.update({
          where: { id: item.id },
          data: { itemStatus },
        });
      }

      // Check if all items are fully dispatched
      const allReservations = soItems.flatMap((item) => item.stockReservations);
      const hasReservations = allReservations.length > 0;
      const allDispatched =
        hasReservations &&
        allReservations.every((r) => r.status === "DISPATCHED");

      const newSOStatus = allDispatched
        ? "FULLY_DISPATCHED"
        : "PARTIALLY_DISPATCHED";

      await tx.salesOrder.update({
        where: { id: salesOrderId },
        data: { status: newSOStatus },
      });

      return createdDN;
    });

    // Return the full dispatch note with relations
    const fullDispatchNote = await prisma.dispatchNote.findUnique({
      where: { id: dispatchNote.id },
      include: {
        packingList: {
          select: {
            id: true,
            plNo: true,
            plDate: true,
          },
        },
        salesOrder: {
          select: {
            id: true,
            soNo: true,
            status: true,
            customer: {
              select: { id: true, name: true },
            },
          },
        },
        dispatchAddress: true,
        transporter: {
          select: { id: true, name: true },
        },
        invoices: true,
      },
    });

    createAuditLog({
      userId: session.user.id,
      action: "CREATE",
      tableName: "DispatchNote",
      recordId: dispatchNote.id,
      newValue: JSON.stringify({ dnNo }),
      companyId,
    }).catch(console.error);

    return NextResponse.json(fullDispatchNote, { status: 201 });
  } catch (error) {
    console.error("Error creating dispatch note:", error);
    return NextResponse.json(
      { error: "Failed to create dispatch note" },
      { status: 500 }
    );
  }
}
