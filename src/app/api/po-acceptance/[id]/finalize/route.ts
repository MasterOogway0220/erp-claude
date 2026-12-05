import { NextRequest, NextResponse } from "next/server";
import { checkAccess } from "@/lib/rbac";
import { ownedWhere, notFound } from "@/lib/access/owned";
import { prisma } from "@/lib/prisma";
import { createAlert } from "@/lib/alerts";
import { cpoStatusAfterIssue } from "@/lib/po-acceptance/advance-cpo";

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  try {
    const { authorized, response, companyId } = await checkAccess("poAcceptance", "write");
    if (!authorized) return response!;

    // Must be the caller's company's before it is issued, its CPO advanced
    // and alerts raised.
    if (!(await prisma.pOAcceptance.count({ where: ownedWhere(id, companyId) }))) {
      return notFound("PO Acceptance");
    }

    const acceptance = await prisma.pOAcceptance.update({
      where: { id },
      data: { status: "ISSUED", pdfGeneratedAt: new Date() },
      include: {
        clientPurchaseOrder: {
          include: {
            customer: {
              select: {
                email: true,
                contactPersonEmail: true,
              },
            },
          },
        },
      },
    });

    // Advance the parent CPO once its acceptance is issued (shared rule).
    const nextCpoStatus = cpoStatusAfterIssue(acceptance.clientPurchaseOrder.status);
    if (nextCpoStatus) {
      await prisma.clientPurchaseOrder.update({
        where: { id: acceptance.clientPurchaseOrderId },
        data: { status: nextCpoStatus },
      });
    }

    // Order Execution trigger (PRD §6): notify QA + Warehouse that an accepted
    // PO is ready for quality definition + material preparation.
    await createAlert({
      companyId: acceptance.companyId,
      type: "MATERIAL_PREPARATION",
      title: `Quality requirements due: ${acceptance.acceptanceNo}`,
      message: `PO accepted (${acceptance.acceptanceNo}): define quality requirements (QAP).`,
      severity: "MEDIUM",
      assignedToRole: "QC",
      relatedModule: "POAcceptance",
      relatedId: acceptance.id,
    });
    await createAlert({
      companyId: acceptance.companyId,
      type: "MATERIAL_PREPARATION",
      title: `Order accepted: ${acceptance.acceptanceNo}`,
      message: `PO accepted (${acceptance.acceptanceNo}): begin material preparation.`,
      severity: "MEDIUM",
      assignedToRole: "STORES",
      relatedModule: "POAcceptance",
      relatedId: acceptance.id,
    });

    const customer = acceptance.clientPurchaseOrder.customer;
    const suggestedRecipient =
      customer.email ??
      customer.contactPersonEmail ??
      acceptance.followUpEmail ??
      "";

    return NextResponse.json({
      pdfUrl: `/api/po-acceptance/${id}/pdf`,
      suggestedRecipient,
      suggestedSubject: `P.O. Acceptance Letter: ${acceptance.acceptanceNo}`,
    });
  } catch (error) {
    console.error("finalize error:", error);
    return NextResponse.json({ error: "Failed to finalize" }, { status: 500 });
  }
}
