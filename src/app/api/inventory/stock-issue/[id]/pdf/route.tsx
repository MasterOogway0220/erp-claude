import { NextRequest, NextResponse } from "next/server";
import { checkAccess } from "@/lib/rbac";
import { prisma } from "@/lib/prisma";
import { loadPdfCompany, companyNotFound } from "@/lib/pdf/company";
import { renderToBuffer } from "@react-pdf/renderer";
import { wrapHtmlForPrint } from "@/lib/pdf/print-wrapper";
import { generateIssueSlipHtml } from "@/lib/pdf/issue-slip-template";
import { IssueSlipDocument } from "@/lib/pdf/issue-slip-pdf";


export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const { authorized, response, companyId } = await checkAccess("stockIssue", "read");
    if (!authorized) return response!;
    if (!companyId) return NextResponse.json({ error: "Not found" }, { status: 404 });

    const stockIssue = await prisma.stockIssue.findFirst({
      where: { id, companyId },
      include: {
        salesOrder: {
          select: {
            soNo: true,
            customer: { select: { name: true } },
          },
        },
        issuedBy: { select: { name: true } },
        authorizedBy: { select: { name: true } },
        items: true,
      },
    });

    if (!stockIssue) {
      return NextResponse.json({ error: "Stock issue not found" }, { status: 404 });
    }

    const companyInfo = await loadPdfCompany(companyId, request.nextUrl.origin);
    if (!companyInfo) return companyNotFound();

    const html = generateIssueSlipHtml(stockIssue as any, companyInfo as any);

    const { searchParams } = new URL(request.url);
    const format = searchParams.get("format");
    if (format === "html") {
      return new NextResponse(wrapHtmlForPrint(html, false), {
        headers: { "Content-Type": "text/html" },
      });
    }

    const pdfBuffer = await renderToBuffer(
      <IssueSlipDocument data={stockIssue as never} company={companyInfo as never} />
    );
    const filename = `Issue-Slip-${stockIssue.issueNo.replace(/\//g, "-")}.pdf`;

    return new NextResponse(new Uint8Array(pdfBuffer), {
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="${filename}"`,
        "Cache-Control": "no-store",
      },
    });
  } catch (error) {
    console.error("Error generating issue slip PDF:", error);
    return NextResponse.json({ error: "Failed to generate PDF" }, { status: 500 });
  }
}
