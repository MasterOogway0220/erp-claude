import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { loadPdfCompany, companyNotFound } from "@/lib/pdf/company";
import { checkAccess } from "@/lib/rbac";
import { renderToBuffer } from "@react-pdf/renderer";
import { ClientStatusReportDocument } from "@/lib/pdf/client-status-report-pdf";


export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ salesOrderId: string }> }
) {
  try {
    const { authorized, response, companyId } = await checkAccess("salesOrder", "read");
    if (!authorized) return response!;

    const { salesOrderId } = await params;

    // Fetch report data from the data API
    const baseUrl = request.nextUrl.origin;
    const dataRes = await fetch(
      `${baseUrl}/api/reports/client-status/${encodeURIComponent(salesOrderId)}`,
      {
        headers: {
          cookie: request.headers.get("cookie") || "",
        },
      }
    );

    if (!dataRes.ok) {
      const err = await dataRes.json();
      return NextResponse.json(err, { status: dataRes.status });
    }

    const reportData = await dataRes.json();

    // Get company info
    const companyInfo = await loadPdfCompany(companyId, request.nextUrl.origin);
    if (!companyInfo) return companyNotFound();

    const pdfBuffer = await renderToBuffer(
      <ClientStatusReportDocument report={reportData} company={companyInfo as never} />
    );

    const filename = `Order-Status-${reportData.salesOrder.soNo.replace(/\//g, "-")}-${new Date().toISOString().split("T")[0]}.pdf`;

    return new NextResponse(new Uint8Array(pdfBuffer), {
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="${filename}"`,
        "Cache-Control": "no-store",
      },
    });
  } catch (error) {
    console.error("Error generating client status PDF:", error);
    return NextResponse.json(
      { error: "Failed to generate PDF" },
      { status: 500 }
    );
  }
}
