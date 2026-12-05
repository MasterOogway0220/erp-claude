import { NextRequest, NextResponse } from "next/server";
import { takeFrom } from "@/lib/pagination";
import { prisma } from "@/lib/prisma";
import { createAuditLog } from "@/lib/audit";
import { generateDocumentNumber } from "@/lib/document-numbering";
import { checkAccess, companyFilter } from "@/lib/rbac";
import { getRate } from "@/lib/fx/get-rate";
import { firstOverBalance } from "@/lib/calc/cpo-balance";
import { cpoGst } from "@/lib/calc/cpo-charges";
import { orderTermRows } from "@/lib/quotations/terms";
import { ownedWhere, notFound, firstForeignRef } from "@/lib/access/owned";

export async function GET(request: NextRequest) {
  try {
    const { authorized, response, companyId } = await checkAccess("clientPO", "read");
    if (!authorized) return response!;

    const { searchParams } = new URL(request.url);
    const search = searchParams.get("search") || "";
    const status = searchParams.get("status") || "";

    const where: any = { ...companyFilter(companyId) };

    if (search) {
      where.OR = [
        { cpoNo: { contains: search } },
        { clientPoNumber: { contains: search } },
        { customer: { name: { contains: search } } },
        { quotation: { quotationNo: { contains: search } } },
      ];
    }

    if (status && status !== "all") {
      where.status = status;
    }

    // `view=list` asks for the summary shape both list screens need.
    //
    // Two screens read this endpoint — the CPO register table and the P.O.
    // acceptance wizard's picker. Neither reads a line item: the register
    // prints `items.length` in an "Items" column and the picker does not even
    // declare `items` on its interface. Everything that prices or copies the
    // lines (the CPO detail page, the acceptance wizard once a CPO is chosen)
    // goes to /api/client-purchase-orders/[id] instead, which is untouched.
    //
    // Both screens also share one React Query key — ["client-purchase-orders",
    // search, status] — so they must agree: if one asked for the summary shape
    // and the other for the full one, whichever loaded first would fill the
    // cache and the other would read the wrong shape out of it. Both send this
    // flag, and the acceptance wizard's literal URL is kept byte-identical to
    // what the register builds for the same key.
    //
    // Opt-in, so a caller that forgets it is merely slow rather than silently
    // handed less data than it needs.
    const summaryOnly = searchParams.get("view") === "list";

    const clientPOs = await prisma.clientPurchaseOrder.findMany({
      take: takeFrom(request.nextUrl.searchParams),
      where,
      include: {
        customer: { select: { id: true, name: true, city: true } },
        quotation: { select: { id: true, quotationNo: true } },
        createdBy: { select: { name: true } },
        // Only the count is shown, so the ids are enough to give it a length.
        items: summaryOnly ? { select: { id: true } } : true,
      },
      orderBy: { createdAt: "desc" },
    });

    return NextResponse.json({ clientPOs });
  } catch (error) {
    console.error("Error fetching client purchase orders:", error);
    return NextResponse.json(
      { error: "Failed to fetch client purchase orders" },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const { authorized, session, response, companyId } = await checkAccess("clientPO", "write");
    if (!authorized) return response!;

    const body = await request.json();
    const {
      customerId,
      quotationId,
      clientPoNumber,
      clientPoDate,
      projectName,
      contactPerson,
      contactEmail,
      contactPhone,
      paymentTerms,
      deliveryTerms,
      deliverySchedule,
      currency,
      remarks,
      deliveryDate,
      bulkOverallRemark,
      items,
      // Additional Charges
      freight,
      freightTaxApplicable,
      tpiCharges,
      tpiTaxApplicable,
      testingCharges,
      testingTaxApplicable,
      packingForwarding,
      packingTaxApplicable,
      insurance,
      insuranceTaxApplicable,
      otherCharges,
      otherChargesTaxApplicable,
      otherChargesDescription,
      // GST
      gstRate,
      supplierState,
      clientState,
    } = body;

    // Validations
    if (!customerId) {
      return NextResponse.json({ error: "Client/Customer is required" }, { status: 400 });
    }
    if (!quotationId) {
      return NextResponse.json({ error: "Reference Quotation is required" }, { status: 400 });
    }
    if (!clientPoNumber) {
      return NextResponse.json({ error: "Client P.O. Number is required" }, { status: 400 });
    }
    if (!items || !Array.isArray(items) || items.length === 0) {
      return NextResponse.json({ error: "At least one item is required" }, { status: 400 });
    }

    // Customer and quotation must be the caller's company's; the quotation's
    // lines (below) are then read only through this scoped quotation.
    const badRef = await firstForeignRef(companyId, [
      ["Customer", customerId, (w) => prisma.customerMaster.count({ where: w })],
    ]);
    if (badRef) return notFound(badRef);

    // Validate quotation exists and belongs to this customer
    const quotation = await prisma.quotation.findFirst({
      where: { ...ownedWhere(quotationId, companyId), deletedAt: null },
      select: { id: true, customerId: true, quotationNo: true, status: true },
    });

    if (!quotation) return notFound("Quotation");
    if (quotation.customerId !== customerId) {
      return NextResponse.json(
        { error: "Selected quotation does not belong to the chosen customer" },
        { status: 400 }
      );
    }

    // Validate each item: qty ordered must not exceed balance
    const quotationItems = await prisma.quotationItem.findMany({
      where: { quotationId },
      include: {
        clientPOItems: {
          include: {
            clientPurchaseOrder: { select: { status: true } },
          },
        },
      },
    });

    const itemBalanceMap = new Map<string, number>();
    for (const qi of quotationItems) {
      const totalOrdered = qi.clientPOItems
        .filter((cpoItem) => cpoItem.clientPurchaseOrder.status !== "CANCELLED")
        .reduce((sum, cpoItem) => sum + Number(cpoItem.qtyOrdered), 0);
      itemBalanceMap.set(qi.id, Math.max(0, Number(qi.quantity) - totalOrdered));
    }

    for (let i = 0; i < items.length; i++) {
      const item = items[i];
      const qtyOrdered = parseFloat(item.qtyOrdered);

      if (isNaN(qtyOrdered) || qtyOrdered <= 0) {
        return NextResponse.json(
          { error: `Item ${i + 1}: Ordered quantity must be a positive number` },
          { status: 400 }
        );
      }

      const balance = itemBalanceMap.get(item.quotationItemId);
      if (balance === undefined) {
        return NextResponse.json(
          { error: `Item ${i + 1}: Quotation item not found` },
          { status: 400 }
        );
      }

      if (qtyOrdered > balance) {
        return NextResponse.json(
          {
            error: `Item ${i + 1} (${item.product || ""}): Ordered qty (${qtyOrdered}) exceeds available balance (${balance}). Already ordered: ${Number(quotationItems.find(qi => qi.id === item.quotationItemId)?.quantity || 0) - balance}`,
          },
          { status: 400 }
        );
      }

      const rate = parseFloat(item.unitRate);
      if (isNaN(rate) || rate <= 0) {
        return NextResponse.json(
          { error: `Item ${i + 1}: Unit rate must be a positive number` },
          { status: 400 }
        );
      }
    }

    // A quoted line may be split into several PO lines; together they must
    // still fit its balance.
    const over = firstOverBalance(
      items.map((it: { quotationItemId: string; qtyOrdered: string | number }) => ({ quotationItemId: it.quotationItemId, qtyOrdered: parseFloat(String(it.qtyOrdered)) })),
      itemBalanceMap
    );
    if (over) {
      const qi = quotationItems.find((q) => q.id === over.quotationItemId);
      return NextResponse.json(
        {
          error: `${qi?.product || "Item"}: split lines order ${over.ordered} in total, more than the available balance (${over.balance})`,
        },
        { status: 400 }
      );
    }

    // Derive currency and exchange rate from customer type
    const customer = await prisma.customerMaster.findUnique({
      where: { id: customerId },
      select: { customerType: true },
    });
    if (!customer) {
      return NextResponse.json({ error: "Customer not found" }, { status: 400 });
    }
    const isInternational = customer.customerType === "INTERNATIONAL";
    const resolvedCurrency = isInternational ? "USD" : "INR";

    let exchangeRate: number | null = null;
    if (resolvedCurrency === "USD") {
      const fx = await getRate("USD", "INR");
      exchangeRate = fx?.rate ?? null;
    }

    // Saved addresses must be the chosen customer's own (the customer is
    // already proven to be this company's). Ignored when a typed address wins.
    const dispatchAddressId = body.dispatchAddressText?.trim() ? null : body.dispatchAddressId || null;
    const billingAddressId = body.billingAddressText?.trim() ? null : body.billingAddressId || null;
    for (const [label, addressId] of [["Dispatch address", dispatchAddressId], ["Billing address", billingAddressId]] as const) {
      if (addressId && !(await prisma.customerDispatchAddress.count({ where: { id: String(addressId), customerId } }))) {
        return notFound(label);
      }
    }

    // Generate CPO number
    const cpoNo = await generateDocumentNumber("CLIENT_PO", companyId);

    // Calculate material value (subtotal)
    const subtotal = items.reduce(
      (sum: number, item: any) => sum + (parseFloat(item.qtyOrdered) * parseFloat(item.unitRate)),
      0
    );

    // Parse additional charges
    const parsedCharges = {
      freight: freight ? parseFloat(freight) : 0,
      freightTaxApplicable: !!freightTaxApplicable,
      tpiCharges: tpiCharges ? parseFloat(tpiCharges) : 0,
      tpiTaxApplicable: !!tpiTaxApplicable,
      testingCharges: testingCharges ? parseFloat(testingCharges) : 0,
      testingTaxApplicable: !!testingTaxApplicable,
      packingForwarding: packingForwarding ? parseFloat(packingForwarding) : 0,
      packingTaxApplicable: !!packingTaxApplicable,
      insurance: insurance ? parseFloat(insurance) : 0,
      insuranceTaxApplicable: !!insuranceTaxApplicable,
      otherCharges: otherCharges ? parseFloat(otherCharges) : 0,
      otherChargesTaxApplicable: !!otherChargesTaxApplicable,
    };

    // Total additional charges (all charges regardless of tax applicability)
    const additionalChargesTotal =
      parsedCharges.freight +
      parsedCharges.tpiCharges +
      parsedCharges.testingCharges +
      parsedCharges.packingForwarding +
      parsedCharges.insurance +
      parsedCharges.otherCharges;

    // Taxable amount = material value + only charges where tax is applicable
    let taxableCharges = 0;
    if (parsedCharges.freightTaxApplicable) taxableCharges += parsedCharges.freight;
    if (parsedCharges.tpiTaxApplicable) taxableCharges += parsedCharges.tpiCharges;
    if (parsedCharges.testingTaxApplicable) taxableCharges += parsedCharges.testingCharges;
    if (parsedCharges.packingTaxApplicable) taxableCharges += parsedCharges.packingForwarding;
    if (parsedCharges.insuranceTaxApplicable) taxableCharges += parsedCharges.insurance;
    if (parsedCharges.otherChargesTaxApplicable) taxableCharges += parsedCharges.otherCharges;

    const taxableAmount = subtotal + taxableCharges;

    // GST calculation based on state comparison. None on an export (non-INR,
    // not delivered in India), whatever rate the form sent.
    const isInterState = !!(supplierState && clientState && supplierState.toLowerCase() !== clientState.toLowerCase());
    const { gstRate: parsedGstRate, cgst, sgst, igst } = cpoGst({
      taxableAmount,
      gstRate: gstRate ? parseFloat(gstRate) : 0,
      currency: resolvedCurrency,
      isDomesticDelivery: Boolean(body.isDomesticDelivery),
      isInterState,
    });

    // Non-taxable charges still add to total
    const nonTaxableCharges = additionalChargesTotal - taxableCharges;
    const grandTotalBeforeRound = subtotal + additionalChargesTotal + cgst + sgst + igst;
    const roundOffAmount = Math.round(grandTotalBeforeRound) - grandTotalBeforeRound;
    const grandTotal = grandTotalBeforeRound + roundOffAmount;

    const createdCPO = await prisma.clientPurchaseOrder.create({
      data: {
        companyId,
        cpoNo,
        customerId,
        quotationId,
        clientPoNumber,
        clientPoDate: clientPoDate ? new Date(clientPoDate) : null,
        deliveryDate: deliveryDate ? new Date(deliveryDate) : null,
        projectName: projectName || null,
        contactPerson: contactPerson || null,
        contactEmail: contactEmail || null,
        contactPhone: contactPhone || null,
        paymentTerms: paymentTerms || null,
        deliveryTerms: deliveryTerms || null,
        deliverySchedule: deliverySchedule || null,
        currency: resolvedCurrency,
        exchangeRate,
        committedDeliveryDate: body.committedDeliveryDate ? new Date(body.committedDeliveryDate) : null,
        isDomesticDelivery: Boolean(body.isDomesticDelivery),
        shipmentAddress: body.shipmentAddress ?? null,
        // A typed one-off address replaces the saved-site pick: FK stays null.
        dispatchAddressText: body.dispatchAddressText?.trim() || null,
        dispatchAddressId,
        billingAddressText: body.billingAddressText?.trim() || null,
        billingAddressId,
        clientPoDocumentPath: body.clientPoDocumentPath || null,
        clientPoDocumentName: body.clientPoDocumentName || null,
        subtotal,
        // Additional charges
        freight: parsedCharges.freight || null,
        freightTaxApplicable: parsedCharges.freightTaxApplicable,
        tpiCharges: parsedCharges.tpiCharges || null,
        tpiTaxApplicable: parsedCharges.tpiTaxApplicable,
        testingCharges: parsedCharges.testingCharges || null,
        testingTaxApplicable: parsedCharges.testingTaxApplicable,
        packingForwarding: parsedCharges.packingForwarding || null,
        packingTaxApplicable: parsedCharges.packingTaxApplicable,
        insurance: parsedCharges.insurance || null,
        insuranceTaxApplicable: parsedCharges.insuranceTaxApplicable,
        otherCharges: parsedCharges.otherCharges || null,
        otherChargesTaxApplicable: parsedCharges.otherChargesTaxApplicable,
        otherChargesDescription: otherChargesDescription?.trim() || null,
        // GST
        additionalChargesTotal: additionalChargesTotal || null,
        taxableAmount,
        gstRate: parsedGstRate || null,
        cgst: cgst || null,
        sgst: sgst || null,
        igst: igst || null,
        supplierState: supplierState || null,
        clientState: clientState || null,
        isInterState,
        roundOff: roundOffAmount !== 0 ? roundOffAmount : null,
        grandTotal,
        remarks: remarks || null,
        createdById: session.user.id,
        // The order's terms: the quotation's offer terms as edited on the form.
        terms: { create: orderTermRows(body.terms) },
        items: {
          create: items.map((item: any, index: number) => ({
            quotationItemId: item.quotationItemId,
            sNo: index + 1,
            product: item.product || null,
            material: item.material || null,
            additionalSpec: item.additionalSpec || null,
            sizeLabel: item.sizeLabel || null,
            od: item.od ? parseFloat(item.od) : null,
            wt: item.wt ? parseFloat(item.wt) : null,
            ends: item.ends || null,
            uom: item.uom || null,
            hsnCode: item.hsnCode || null,
            poSlNo: item.poSlNo ?? null,
            poItemCode: item.poItemCode ?? null,
            itemDescription: item.itemDescription?.trim() || null,
            rateRemark: item.rateRemark ?? null,
            qtyRemark: item.qtyRemark ?? null,
            qtyOrdered: parseFloat(item.qtyOrdered),
            unitRate: parseFloat(item.unitRate),
            amount: parseFloat(item.qtyOrdered) * parseFloat(item.unitRate),
            deliveryDate: item.deliveryDate ? new Date(item.deliveryDate) : null,
            remark: item.remark || null,
          })),
        },
      },
      include: {
        customer: true,
        quotation: { select: { quotationNo: true } },
        items: true,
      },
    });

    // Create rate revisions for negotiated rates
    const rateRevisions = [];
    for (let idx = 0; idx < createdCPO.items.length; idx++) {
      const createdItem = createdCPO.items[idx];
      const inputItem = items[idx];
      if (inputItem?.quotedRate && Number(inputItem.quotedRate) !== Number(inputItem.unitRate)) {
        rateRevisions.push({
          clientPOItemId: createdItem.id,
          oldRate: inputItem.quotedRate,
          newRate: inputItem.unitRate,
          remark: inputItem.rateRemark || "Rate negotiated at PO registration",
          overallRemark: bulkOverallRemark || null,
          changedById: session.user.id,
          companyId: companyId!,
        });
      }
    }
    if (rateRevisions.length > 0) {
      await prisma.rateRevision.createMany({ data: rateRevisions });
    }

    createAuditLog({
      userId: session.user.id,
      companyId,
      action: "CREATE",
      tableName: "ClientPurchaseOrder",
      recordId: createdCPO.id,
      newValue: JSON.stringify({
        cpoNo: createdCPO.cpoNo,
        clientPoNumber,
        quotationNo: createdCPO.quotation.quotationNo,
      }),
    }).catch(console.error);

    return NextResponse.json(createdCPO, { status: 201 });
  } catch (error: any) {
    console.error("Error creating client purchase order:", error);
    return NextResponse.json(
      { error: error?.message || "Failed to create client purchase order" },
      { status: 500 }
    );
  }
}
