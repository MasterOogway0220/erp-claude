import { NextRequest, NextResponse } from "next/server";
import { takeFrom } from "@/lib/pagination";
import { prisma } from "@/lib/prisma";
import { createAuditLog } from "@/lib/audit";
import { generateDocumentNumber } from "@/lib/document-numbering";
import { SOStatus } from "@prisma/client";
import { checkAccess, companyFilter } from "@/lib/rbac";
import { validateTraceability } from "@/lib/validators/business-rules";
import { firstForeignRef, notFound, ownedRelation } from "@/lib/access/owned";

export async function GET(request: NextRequest) {
  try {
    const { authorized, session, response, companyId } = await checkAccess("salesOrder", "read");
    if (!authorized) return response!;

    const { searchParams } = new URL(request.url);
    const search = searchParams.get("search") || "";
    const status = searchParams.get("status") as SOStatus | null;

    const where: any = { ...companyFilter(companyId) };

    if (search) {
      where.OR = [
        { soNo: { contains: search } },
        { customer: { name: { contains: search } } },
        { customerPoNo: { contains: search } },
      ];
    }

    if (status) {
      where.status = status;
    }

    // `view=list` asks for the summary shape the three list screens need.
    //
    // Eight screens read this endpoint. Three of them — the sales list, the
    // client-status report and the packing-list picker — only pick a sales
    // order out of a dropdown or a table: between them they use the customer's
    // name, city and email, the quotation number, and how many lines there
    // are. The rest copy the lines into a document they are building and need
    // every field.
    //
    // Those three also share one React Query key (["sales-orders"]), so they
    // must agree: if one asked for the summary shape and another for the full
    // one, whichever loaded first would populate the cache and the other would
    // read the wrong shape out of it. All three send this flag.
    //
    // Opt-in, so a caller that forgets it is merely slow rather than silently
    // handed less data than it needs.
    const summaryOnly = searchParams.get("view") === "list";

    const clientPurchaseOrderId = searchParams.get("clientPurchaseOrderId");
    if (clientPurchaseOrderId) {
      where.clientPurchaseOrderId = clientPurchaseOrderId;
    }

    const salesOrders = await prisma.salesOrder.findMany({
      take: takeFrom(request.nextUrl.searchParams),
      where,
      include: {
        customer: summaryOnly
          ? { select: { id: true, name: true, city: true, email: true } }
          : true,
        quotation: { select: { quotationNo: true } },
        // Only the count is shown, so the ids are enough to give it a length.
        items: summaryOnly ? { select: { id: true } } : true,
      },
      orderBy: { soDate: "desc" },
    });

    return NextResponse.json({ salesOrders });
  } catch (error) {
    console.error("Error fetching sales orders:", error);
    return NextResponse.json(
      { error: "Failed to fetch sales orders" },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const { authorized, session, response, companyId } = await checkAccess("salesOrder", "write");
    if (!authorized) return response!;

    const body = await request.json();
    const {
      customerId,
      quotationId,
      customerPoNo,
      customerPoDate,
      customerPoDocument,
      projectName,
      deliverySchedule,
      paymentTerms,
      items,
      forceCreate,
      sourceTenderId,
    } = body;

    if (!customerId) {
      return NextResponse.json(
        { error: "Customer is required" },
        { status: 400 }
      );
    }

    // Validate items array
    if (!items || !Array.isArray(items) || items.length === 0) {
      return NextResponse.json(
        { error: "At least one line item is required" },
        { status: 400 }
      );
    }

    // Validate individual items
    for (let i = 0; i < items.length; i++) {
      const item = items[i];
      const qty = parseFloat(item.quantity);
      const rate = parseFloat(item.unitRate);
      if (isNaN(qty) || qty <= 0) {
        return NextResponse.json(
          { error: `Item ${i + 1}: Quantity must be a positive number` },
          { status: 400 }
        );
      }
      if (isNaN(rate) || rate <= 0) {
        return NextResponse.json(
          { error: `Item ${i + 1}: Unit rate must be a positive number` },
          { status: 400 }
        );
      }
    }

    // Every id in the body must be the caller's company's, checked before the
    // traceability lookup (which would echo a foreign quotation's number) and
    // before the quotation is marked WON.
    const badRef = await firstForeignRef(companyId, [
      ["Customer", customerId, (w) => prisma.customerMaster.count({ where: w })],
      ["Quotation", quotationId, (w) => prisma.quotation.count({ where: w })],
      ["Tender", sourceTenderId, (w) => prisma.tender.count({ where: w })],
    ]);
    if (badRef) return notFound(badRef);

    // Quoted-line links must point at lines of one of the caller's quotations.
    const quotationItemIds = Array.from(
      new Set(
        (items as { quotationItemId?: unknown }[])
          .map((item) => item.quotationItemId)
          .filter((v): v is string => typeof v === "string" && v !== "")
      )
    );
    if (quotationItemIds.length > 0) {
      const ownedLines = await prisma.quotationItem.count({
        where: { id: { in: quotationItemIds }, quotation: ownedRelation(companyId) },
      });
      if (ownedLines !== quotationItemIds.length) return notFound("Quotation item");
    }

    // Traceability enforcement: SO must link to approved quotation or customer PO
    const traceability = await validateTraceability("SALES_ORDER", { quotationId, customerPoNo });
    if (!traceability.isValid) {
      return NextResponse.json({ error: traceability.errors.join(". ") }, { status: 400 });
    }

    // Prevent duplicate SOs from the same quotation
    if (quotationId) {
      const existingSO = await prisma.salesOrder.findFirst({
        where: {
          quotationId,
          status: { not: "CANCELLED" },
        },
        select: { soNo: true },
      });
      if (existingSO) {
        return NextResponse.json(
          { error: `Quotation already linked to Sales Order ${existingSO.soNo}. Cannot create duplicate.` },
          { status: 400 }
        );
      }
    }

    // Credit limit enforcement
    const customer = await prisma.customerMaster.findUnique({
      where: { id: customerId },
      select: { creditLimit: true, name: true },
    });

    if (customer?.creditLimit && Number(customer.creditLimit) > 0 && !forceCreate) {
      const creditLimit = Number(customer.creditLimit);

      // Calculate total outstanding: sum of unpaid invoice amounts minus payment receipts
      const unpaidInvoices = await prisma.invoice.findMany({
        where: {
          customerId,
          status: { in: ["SENT", "PARTIALLY_PAID"] },
        },
        select: {
          totalAmount: true,
          paymentReceipts: { select: { amountReceived: true } },
        },
      });

      const outstanding = unpaidInvoices.reduce((sum, inv) => {
        const paid = inv.paymentReceipts.reduce((s, p) => s + Number(p.amountReceived), 0);
        return sum + Number(inv.totalAmount) - paid;
      }, 0);

      // Calculate new SO value from items
      const newSOValue = items.reduce(
        (sum: number, item: any) => sum + (parseFloat(item.quantity) * parseFloat(item.unitRate) || 0),
        0
      );

      if (outstanding + newSOValue > creditLimit) {
        return NextResponse.json(
          {
            error: `Credit limit exceeded. Outstanding: \u20B9${outstanding.toLocaleString("en-IN", { minimumFractionDigits: 2 })}, New SO: \u20B9${newSOValue.toLocaleString("en-IN", { minimumFractionDigits: 2 })}, Credit Limit: \u20B9${creditLimit.toLocaleString("en-IN", { minimumFractionDigits: 2 })}`,
            creditLimitExceeded: true,
            outstanding,
            newSOValue,
            creditLimit,
          },
          { status: 400 }
        );
      }
    }

    // Generate SO number
    const soNo = await generateDocumentNumber("SALES_ORDER", companyId);

    // Use transaction to create SO + update quotation atomically
    const salesOrder = await prisma.$transaction(async (tx) => {
      const so = await tx.salesOrder.create({
        data: {
          companyId,
          soNo,
          customerId,
          quotationId: quotationId || null,
          customerPoNo: customerPoNo || null,
          customerPoDate: customerPoDate ? new Date(customerPoDate) : null,
          customerPoDocument: customerPoDocument || null,
          projectName: projectName || null,
          deliverySchedule: deliverySchedule || null,
          paymentTerms: paymentTerms || null,
          sourceTenderId: sourceTenderId || null,
          poAcceptanceStatus: "PENDING",
          items: {
            create: items.map((item: any, index: number) => ({
              sNo: index + 1,
              product: item.product || null,
              material: item.material || null,
              additionalSpec: item.additionalSpec || null,
              sizeLabel: item.sizeLabel || null,
              od: item.od ? parseFloat(item.od) : null,
              wt: item.wt ? parseFloat(item.wt) : null,
              ends: item.ends || null,
              // The line's unit (Nos/Mtr) and a non-standard line's own
              // description. Callers that do not send them store null, as before.
              uom: item.uom || null,
              itemDescription: item.itemDescription || null,
              // The quoted line a line was taken from (the order Review step
              // compares against it); null from callers that do not send it.
              quotationItemId: item.quotationItemId || null,
              quantity: parseFloat(item.quantity),
              unitRate: parseFloat(item.unitRate),
              amount: parseFloat(item.quantity) * parseFloat(item.unitRate),
              deliveryDate: item.deliveryDate ? new Date(item.deliveryDate) : null,
              unitWeight: item.unitWeight ? parseFloat(item.unitWeight) : null,
              totalWeightMT: item.totalWeightMT ? parseFloat(item.totalWeightMT) : null,
            })),
          },
        },
        include: {
          customer: true,
          items: true,
        },
      });

      // Update quotation status if linked — inside same transaction
      if (quotationId) {
        await tx.quotation.update({
          where: { id: quotationId },
          data: { status: "WON" },
        });
      }

      return so;
    });

    createAuditLog({
      userId: session.user.id,
      companyId,
      action: "CREATE",
      tableName: "SalesOrder",
      recordId: salesOrder.id,
      newValue: JSON.stringify({ soNo: salesOrder.soNo }),
    }).catch(console.error);

    return NextResponse.json(salesOrder, { status: 201 });
  } catch (error) {
    console.error("Error creating sales order:", error);
    return NextResponse.json(
      { error: "Failed to create sales order" },
      { status: 500 }
    );
  }
}
