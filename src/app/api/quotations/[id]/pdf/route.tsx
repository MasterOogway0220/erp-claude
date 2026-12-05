import { NextRequest, NextResponse } from "next/server";
import { renderToBuffer } from "@react-pdf/renderer";
import React from "react";
import { checkAccess } from "@/lib/rbac";
import { prisma } from "@/lib/prisma";
import { loadPdfCompany, companyNotFound } from "@/lib/pdf/company";
import { QuotationPDF } from "@/lib/pdf/quotation-pdf";
import { displayInquiryNo } from "@/lib/quotations/display";
import { cleanTermValue } from "@/lib/quotations/terms";

// Cold start + cross-region DB latency can push the first render well past
// 30s; a killed function surfaces to the user as a failed download.
export const maxDuration = 60;
export const dynamic = "force-dynamic";


export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const { authorized, response, companyId } = await checkAccess("quotation", "read");
    if (!authorized) return response!;
    if (!companyId) return NextResponse.json({ error: "Not found" }, { status: 404 });

    const { searchParams } = new URL(request.url);
    const variant = searchParams.get("variant") || "auto";
    const isUnquoted = variant === "unquoted";
    const pdfVariant: "QUOTED" | "UNQUOTED" = isUnquoted ? "UNQUOTED" : "QUOTED";

    const quotation = await prisma.quotation.findFirst({
      where: { id, companyId, deletedAt: null },
      include: {
        customer: true,
        preparedBy: { select: { name: true, email: true, phone: true } },
        dealOwner: { select: { name: true, email: true, phone: true } },
        buyer: true,
        items: {
          orderBy: { sNo: "asc" },
          include: { materialCode: true },
        },
        terms: { orderBy: { termNo: "asc" } },
      },
    });

    if (!quotation) {
      return NextResponse.json({ error: "Quotation not found" }, { status: 404 });
    }

    const company = await loadPdfCompany(companyId, request.nextUrl.origin);
    if (!company) return companyNotFound();


    // Anything not yet approved (or already invalidated) carries a DRAFT
    // watermark so it can't be mistaken for a final quotation.
    const isFinal = ["APPROVED", "SENT", "WON"].includes(quotation.status);

    const pdfBuffer = await renderToBuffer(
      React.createElement(QuotationPDF, {
        // Some customers' saved terms begin with ": ", which printed after the
        // template's own colon as "Price : : Ex-Godown".
        quotation: {
          ...quotation,
          terms: quotation.terms.map((t) => ({ ...t, termValue: cleanTermValue(t.termValue) })),
        },
        company,
        variant: pdfVariant,
        watermark: !isFinal,
      }) as any
    );

    // Build filename
    const qtnParts = quotation.quotationNo.split("/");
    const qtnNum = qtnParts[qtnParts.length - 1] || quotation.quotationNo.replace(/\//g, "-");
    const clientName = (quotation.customer?.name || "").toUpperCase().replace(/[^A-Z0-9 ]/g, "").trim();
    const inqNo = displayInquiryNo(quotation.inquiryNo);
    const isNonStandard = quotation.quotationCategory === "NON_STANDARD";

    let filename: string;
    if (isNonStandard) {
      filename = isUnquoted
        ? `TECHNICAL-QUT-${qtnNum}-${clientName}${inqNo ? `-${inqNo}` : ""}.pdf`
        : `COMMERCIAL-QUT-${qtnNum}-${clientName}${inqNo ? `-${inqNo}` : ""}.pdf`;
    } else {
      filename = isUnquoted
        ? `TECHNICAL-QUT-${qtnNum}-${clientName}${inqNo ? `-${inqNo}` : ""}.pdf`
        : `PRICED-QUT-${qtnNum}-${clientName}${inqNo ? `-${inqNo}` : ""}.pdf`;
    }

    if (!isFinal) {
      filename = `DRAFT-${filename}`;
    }

    return new NextResponse(new Uint8Array(pdfBuffer), {
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="${filename}"`,
        // The same URL serves every download of this quotation; a cached copy
        // would keep printing pre-edit data.
        "Cache-Control": "no-store",
      },
    });
  } catch (error) {
    console.error("Error generating PDF:", error);
    return NextResponse.json({ error: "Failed to generate PDF" }, { status: 500 });
  }
}
