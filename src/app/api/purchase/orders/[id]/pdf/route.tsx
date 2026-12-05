import { NextRequest, NextResponse } from "next/server";
import { checkAccess } from "@/lib/rbac";
import { prisma } from "@/lib/prisma";
import { loadPdfCompany, companyNotFound } from "@/lib/pdf/company";
import { renderToBuffer } from "@react-pdf/renderer";
import { PurchaseOrderDocument } from "@/lib/pdf/purchase-order-pdf";


export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const { authorized, response, companyId } = await checkAccess("purchaseOrder", "read");
    if (!authorized) return response!;
    if (!companyId) return NextResponse.json({ error: "Not found" }, { status: 404 });

    const purchaseOrder = await prisma.purchaseOrder.findFirst({
      where: { id, companyId },
      include: {
        vendor: true,
        salesOrder: { select: { id: true, soNo: true } },
        purchaseRequisition: { select: { id: true, prNo: true } },
        items: { orderBy: { sNo: "asc" } },
      },
    });

    if (!purchaseOrder) {
      return NextResponse.json(
        { error: "Purchase order not found" },
        { status: 404 }
      );
    }

    // Fetch approvedBy user if set
    let approvedByUser = null;
    if (purchaseOrder.approvedById) {
      approvedByUser = await prisma.user.findUnique({
        where: { id: purchaseOrder.approvedById },
        select: { name: true },
      });
    }

    const companyInfo = await loadPdfCompany(companyId, request.nextUrl.origin);
    if (!companyInfo) return companyNotFound();

    const pdfBuffer = await renderToBuffer(
      <PurchaseOrderDocument
        po={
          {
            ...purchaseOrder,
            totalAmount: Number(purchaseOrder.totalAmount),
            approvedBy: approvedByUser,
            items: purchaseOrder.items,
          } as never
        }
        company={companyInfo as never}
      />
    );
    const filename = `${purchaseOrder.poNo.replace(/\//g, "-")}.pdf`;

    return new NextResponse(new Uint8Array(pdfBuffer), {
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="${filename}"`,
        "Cache-Control": "no-store",
      },
    });
  } catch (error) {
    console.error("Error generating PO PDF:", error);
    return NextResponse.json(
      { error: "Failed to generate PDF" },
      { status: 500 }
    );
  }
}
