import { NextRequest, NextResponse } from "next/server";
import { takeFrom } from "@/lib/pagination";
import { prisma } from "@/lib/prisma";
import { createAuditLog } from "@/lib/audit";
import { generateDocumentNumber } from "@/lib/document-numbering";
import { numberToWords } from "@/lib/amount-in-words";
import { InvoiceStatus, InvoiceType } from "@prisma/client";
import { checkAccess, companyFilter } from "@/lib/rbac";
import { firstForeignRef, notFound, ownedWhere } from "@/lib/access/owned";

export async function GET(request: NextRequest) {
  try {
    const { authorized, session, response, companyId } = await checkAccess("invoice", "read");
    if (!authorized) return response!;

    const { searchParams } = new URL(request.url);
    const search = searchParams.get("search") || "";
    const status = searchParams.get("status") as InvoiceStatus | null;
    const invoiceType = searchParams.get("invoiceType") as InvoiceType | null;

    const where: any = { ...companyFilter(companyId) };

    if (search) {
      where.OR = [
        { invoiceNo: { contains: search } },
        { customer: { name: { contains: search } } },
      ];
    }

    if (status) {
      where.status = status;
    }

    if (invoiceType) {
      where.invoiceType = invoiceType;
    }

    // `view=list` asks for the summary shape the dispatch list needs.
    //
    // The credit-note and debit-note screens read this endpoint to price a
    // note against an invoice's lines, and the payment screen reads it to see
    // what has already been received — so items and paymentReceipts have to
    // stay available. The dispatch list shows neither: it draws the invoice
    // number, date, type, vehicle, status, total and the customer's name.
    //
    // Opt-in, so a caller that forgets the flag is slow rather than broken.
    const summaryOnly = searchParams.get("view") === "list";

    const invoices = await prisma.invoice.findMany({
      take: takeFrom(request.nextUrl.searchParams),
      where,
      include: {
        dispatchNote: {
          select: { id: true, dnNo: true, dispatchDate: true },
        },
        salesOrder: {
          select: { id: true, soNo: true },
        },
        customer: summaryOnly
          ? { select: { id: true, name: true } }
          : true,
        originalInvoice: {
          select: { id: true, invoiceNo: true, totalAmount: true },
        },
        linkedNotes: {
          select: { id: true, invoiceNo: true, invoiceType: true, totalAmount: true, status: true },
        },
        // The dispatch list shows no line detail and no receipts, so the
        // summary shape omits both entirely rather than narrowing them.
        ...(summaryOnly ? {} : { items: true, paymentReceipts: true }),
      },
      orderBy: { invoiceDate: "desc" },
    });

    return NextResponse.json({ invoices });
  } catch (error) {
    console.error("Error fetching invoices:", error);
    return NextResponse.json(
      { error: "Failed to fetch invoices" },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const { authorized, session, response, companyId } = await checkAccess("invoice", "write");
    if (!authorized) return response!;

    const body = await request.json();
    const {
      dispatchNoteId,
      salesOrderId,
      customerId,
      warehouseId,
      invoiceType,
      originalInvoiceId,
      dueDate,
      eWayBillNo,
      currency,
      tcsAmount,
      roundOff,
      amountInWords,
      placeOfSupply,
      customerGstin,
      items,
    } = body;

    if (!salesOrderId) {
      return NextResponse.json(
        { error: "Sales Order is required" },
        { status: 400 }
      );
    }

    if (!customerId) {
      return NextResponse.json(
        { error: "Customer is required" },
        { status: 400 }
      );
    }

    if (!items || items.length === 0) {
      return NextResponse.json(
        { error: "At least one item is required" },
        { status: 400 }
      );
    }

    const bad = await firstForeignRef(companyId, [
      ["Sales Order", salesOrderId, (w) => prisma.salesOrder.count({ where: w })],
      ["Customer", customerId, (w) => prisma.customerMaster.count({ where: w })],
      ["Dispatch Note", dispatchNoteId, (w) => prisma.dispatchNote.count({ where: w })],
      ["Warehouse", warehouseId, (w) => prisma.warehouseMaster.count({ where: w })],
      ["Original invoice", originalInvoiceId, (w) => prisma.invoice.count({ where: w })],
    ]);
    if (bad) return notFound(bad);

    const isCreditNote = invoiceType === "CREDIT_NOTE";
    const isDebitNote = invoiceType === "DEBIT_NOTE";
    const isCreditOrDebit = isCreditNote || isDebitNote;

    // Validate originalInvoiceId for credit/debit notes
    if (isCreditOrDebit) {
      if (!originalInvoiceId) {
        return NextResponse.json(
          { error: "Original invoice is required for credit/debit notes" },
          { status: 400 }
        );
      }
      const originalInvoice = await prisma.invoice.findFirst({
        where: ownedWhere(originalInvoiceId, companyId),
      });
      if (!originalInvoice) return notFound("Original invoice");
      if (originalInvoice.status === "CANCELLED") {
        return NextResponse.json(
          { error: "Cannot create credit/debit note against a cancelled invoice" },
          { status: 400 }
        );
      }
    }

    // Fetch customer to determine GST applicability based on state
    const customer = await prisma.customerMaster.findFirst({
      where: ownedWhere(customerId, companyId),
    });

    if (!customer) return notFound("Customer");

    // Generate invoice number based on type
    let docType: "CREDIT_NOTE" | "DEBIT_NOTE" | "INVOICE_EXPORT" | "INVOICE_DOMESTIC";
    if (isCreditNote) docType = "CREDIT_NOTE";
    else if (isDebitNote) docType = "DEBIT_NOTE";
    else if (invoiceType === "EXPORT") docType = "INVOICE_EXPORT";
    else docType = "INVOICE_DOMESTIC";


    // Calculate subtotal from items
    const subtotal = items.reduce(
      (sum: number, item: any) => sum + parseFloat(item.amount),
      0
    );

    // Calculate GST based on customer state and invoice type
    let cgst = 0;
    let sgst = 0;
    let igst = 0;

    const isExport = invoiceType === "EXPORT";
    if (!isExport) {
      // Use the first item's tax rate as the applicable rate
      // For domestic invoices, calculate GST based on customer state
      const taxRate = items[0]?.taxRate ? parseFloat(items[0].taxRate) : 0;

      if (taxRate > 0) {
        const companyState = "Maharashtra";

        if (customer.state === companyState) {
          // Intra-state: CGST + SGST (each = subtotal * taxRate / 200)
          cgst = subtotal * taxRate / 200;
          sgst = subtotal * taxRate / 200;
        } else {
          // Inter-state: IGST (= subtotal * taxRate / 100)
          igst = subtotal * taxRate / 100;
        }
      }
    }
    // For export invoices, all taxes remain 0

    const parsedTcsAmount = tcsAmount ? parseFloat(tcsAmount) : 0;
    const parsedRoundOff = roundOff ? parseFloat(roundOff) : 0;
    const totalAmount = subtotal + cgst + sgst + igst + parsedTcsAmount + parsedRoundOff;
    const effectiveCurrency = currency || "INR";

    // Auto-calculate amount in words if not provided
    const computedAmountInWords = amountInWords || numberToWords(totalAmount, effectiveCurrency);

    // Number and invoice commit together, so a failed save leaves no gap in the GST series.
    const invoice = await prisma.$transaction(async (tx) => tx.invoice.create({
      data: {
        invoiceNo: await generateDocumentNumber(docType, companyId, tx),
        invoiceType: invoiceType || "DOMESTIC",
        dispatchNoteId: dispatchNoteId || null,
        salesOrderId,
        customerId,
        ...(companyId && { companyId }),
        warehouseId: warehouseId || null,
        originalInvoiceId: originalInvoiceId || null,
        subtotal,
        cgst,
        sgst,
        igst,
        tcsAmount: parsedTcsAmount,
        roundOff: parsedRoundOff,
        amountInWords: computedAmountInWords,
        placeOfSupply: placeOfSupply || null,
        customerGstin: customerGstin || null,
        totalAmount,
        currency: effectiveCurrency,
        dueDate: dueDate ? new Date(dueDate) : null,
        eWayBillNo: eWayBillNo || null,
        status: "DRAFT",
        items: {
          create: items.map((item: any, index: number) => ({
            sNo: item.sNo || index + 1,
            description: item.description || null,
            heatNo: item.heatNo || null,
            sizeLabel: item.sizeLabel || null,
            uom: item.uom || null,
            quantity: parseFloat(item.quantity),
            unitRate: parseFloat(item.unitRate),
            amount: parseFloat(item.amount),
            hsnCode: item.hsnCode || null,
            taxRate: item.taxRate ? parseFloat(item.taxRate) : null,
          })),
        },
      },
      include: {
        dispatchNote: {
          select: { id: true, dnNo: true },
        },
        salesOrder: {
          select: { id: true, soNo: true },
        },
        customer: true,
        items: true,
      },
    }));

    createAuditLog({
      userId: session.user.id,
      action: "CREATE",
      tableName: "Invoice",
      recordId: invoice.id,
      newValue: JSON.stringify({ invoiceNo: invoice.invoiceNo }),
      companyId,
    }).catch(console.error);

    return NextResponse.json(invoice, { status: 201 });
  } catch (error) {
    console.error("Error creating invoice:", error);
    return NextResponse.json(
      { error: "Failed to create invoice" },
      { status: 500 }
    );
  }
}
