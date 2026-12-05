import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { createAuditLog } from "@/lib/audit";
import { numberToWords } from "@/lib/amount-in-words";
import { checkAccess, companyFilter } from "@/lib/rbac";
import { normalizeItemPricing, parseRate, unpricedItemsError } from "@/lib/quotations/pricing";
import { dealOwnerPatch } from "@/lib/quotations/deal-owner";
import { resolveUpdateCurrency } from "@/lib/quotations/currency";
import { rememberClientItems } from "@/lib/quotations/client-items";
import { softDeleteData } from "@/lib/soft-delete";
import { firstForeignRef, notFound, ownedRelation } from "@/lib/access/owned";

// Valid quotation status transitions
const VALID_QUOTATION_TRANSITIONS: Record<string, string[]> = {
  DRAFT: ["PENDING_APPROVAL"],
  PENDING_APPROVAL: ["APPROVED", "REJECTED"],
  REJECTED: ["DRAFT"],
  APPROVED: ["SENT"],
  SENT: ["WON", "LOST", "EXPIRED"],
  EXPIRED: [], // Terminal for this revision; can create new revision
  LOST: [], // Can create new revision from LOST
  WON: [], // Terminal
  SUPERSEDED: [], // Terminal
  CANCELLED: [], // Terminal
  REVISED: [], // Legacy status - terminal
};

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const { authorized, response, companyId } = await checkAccess("quotation", "read");
    if (!authorized) return response!;

    const quotation = await prisma.quotation.findFirst({
      where: { id, ...companyFilter(companyId), deletedAt: null },
      include: {
        customer: true,
        buyer: true,
        preparedBy: { select: { name: true, email: true } },
        approvedBy: { select: { name: true } },
        dealOwner: { select: { name: true } },
        items: { orderBy: { sNo: "asc" }, include: { materialCode: true } },
        terms: { orderBy: { termNo: "asc" } },
        salesOrders: { select: { id: true, soNo: true, createdAt: true } },
        parentQuotation: {
          select: {
            id: true,
            quotationNo: true,
            version: true,
            quotationDate: true,
            status: true,
          },
        },
        childQuotations: {
          select: {
            id: true,
            quotationNo: true,
            version: true,
            quotationDate: true,
            status: true,
          },
          orderBy: { version: "asc" },
        },
        paymentTerms: true,
        deliveryTerms: true,
      },
    });

    if (!quotation) {
      return NextResponse.json({ error: "Quotation not found" }, { status: 404 });
    }

    // Fetch full revision chain (all revisions with same quotationNo)
    const revisionChain = await prisma.quotation.findMany({
      // Quotation numbers are per-company series, so another company can hold
      // the same number: the chain must stay inside the caller's company.
      where: { quotationNo: quotation.quotationNo, ...companyFilter(companyId), deletedAt: null },
      select: {
        id: true,
        quotationNo: true,
        version: true,
        quotationDate: true,
        status: true,
        revisionTrigger: true,
        grandTotal: true,
        preparedBy: { select: { name: true } },
        sentDate: true,
        changeSnapshot: true,
      },
      orderBy: { version: "asc" },
    });

    return NextResponse.json({ quotation, revisionChain });
  } catch (error) {
    console.error("Error fetching quotation:", error);
    return NextResponse.json(
      { error: "Failed to fetch quotation" },
      { status: 500 }
    );
  }
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const { authorized, session, response, companyId } = await checkAccess("quotation", "write");
    if (!authorized) return response!;

    const body = await request.json();
    const { status, approvalRemarks, lossReason, lossCompetitor, lossNotes } = body;

    const existing = await prisma.quotation.findFirst({
      where: { id, ...companyFilter(companyId), deletedAt: null },
      select: {
        status: true,
        quotationNo: true,
        version: true,
        items: { select: { sNo: true, unitRate: true, isRegret: true } },
      },
    });

    if (!existing) {
      return NextResponse.json({ error: "Quotation not found" }, { status: 404 });
    }

    // Validate status transition
    if (status) {
      const allowedTransitions = VALID_QUOTATION_TRANSITIONS[existing.status];
      if (!allowedTransitions || !allowedTransitions.includes(status)) {
        return NextResponse.json(
          { error: `Invalid status transition from ${existing.status} to ${status}` },
          { status: 400 }
        );
      }
    }

    // Price gate: drafts may be unpriced, but every item needs a unit rate
    // before the quotation can enter the approval flow.
    if (status === "PENDING_APPROVAL" || status === "APPROVED") {
      const priceError = unpricedItemsError(
        existing.items,
        status === "APPROVED"
          ? "Add prices to all items before approving."
          : "Add prices to all items before submitting for approval."
      );
      if (priceError) {
        return NextResponse.json({ error: priceError }, { status: 400 });
      }
    }

    // Only MANAGEMENT or SUPER_ADMIN can approve/reject quotations
    if (status === "APPROVED" || status === "REJECTED") {
      const { authorized: canApprove, response: approveResponse } = await checkAccess("quotation", "approve");
      if (!canApprove) return approveResponse!;
    }

    // Remarks are mandatory when rejecting
    if (status === "REJECTED" && !approvalRemarks) {
      return NextResponse.json(
        { error: "Remarks are required when rejecting a quotation" },
        { status: 400 }
      );
    }

    // Loss reason is mandatory when marking as LOST
    if (status === "LOST" && !lossReason) {
      return NextResponse.json(
        { error: "Loss reason is required when marking a quotation as lost" },
        { status: 400 }
      );
    }

    // Build update data
    const updateData: any = {};
    if (status) updateData.status = status;

    if (status === "APPROVED") {
      updateData.approvedById = session.user.id;
      updateData.approvalDate = new Date();
      updateData.approvalRemarks = approvalRemarks || null;
    }

    if (status === "REJECTED") {
      updateData.approvedById = session.user.id;
      updateData.approvalDate = new Date();
      updateData.approvalRemarks = approvalRemarks;
    }

    if (status === "LOST") {
      updateData.lossReason = lossReason;
      updateData.lossCompetitor = lossCompetitor || null;
      updateData.lossNotes = lossNotes || null;
    }

    const updated = await prisma.quotation.update({
      where: { id },
      data: updateData,
      include: {
        customer: true,
        items: true,
        terms: true,
      },
    });

    // Auto-supersede: When a revision is marked WON, supersede all others in the chain
    if (status === "WON") {
      await prisma.quotation.updateMany({
        where: {
          quotationNo: existing.quotationNo,
          ...companyFilter(companyId),
          id: { not: id },
          status: { in: ["SENT", "APPROVED", "EXPIRED", "REVISED"] },
        },
        data: { status: "SUPERSEDED" },
      });
    }

    // Determine specific audit action based on status transition
    let auditAction: "APPROVE" | "REJECT" | "SUBMIT_FOR_APPROVAL" | "STATUS_CHANGE";
    if (status === "APPROVED") {
      auditAction = "APPROVE";
    } else if (status === "REJECTED") {
      auditAction = "REJECT";
    } else if (status === "PENDING_APPROVAL") {
      auditAction = "SUBMIT_FOR_APPROVAL";
    } else {
      auditAction = "STATUS_CHANGE";
    }

    await createAuditLog({
      userId: session.user.id,
      action: auditAction,
      tableName: "Quotation",
      recordId: id,
      fieldName: "status",
      oldValue: existing.status,
      newValue: JSON.stringify({
        status: updated.status,
        ...(approvalRemarks ? { remarks: approvalRemarks } : {}),
        ...(lossReason ? { lossReason } : {}),
        ...(lossCompetitor ? { lossCompetitor } : {}),
      }),
      companyId,
    });

    return NextResponse.json(updated);
  } catch (error) {
    console.error("Error updating quotation:", error);
    return NextResponse.json(
      { error: "Failed to update quotation" },
      { status: 500 }
    );
  }
}

// DELETE — Delete DRAFT quotation only
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const { authorized, session, response, companyId } = await checkAccess("quotation", "delete");
    if (!authorized) return response!;

    const existing = await prisma.quotation.findFirst({
      where: { id, ...companyFilter(companyId), deletedAt: null },
      select: { status: true, quotationNo: true },
    });

    if (!existing) {
      return NextResponse.json({ error: "Quotation not found" }, { status: 404 });
    }

    if (existing.status !== "DRAFT") {
      return NextResponse.json(
        { error: "Only DRAFT quotations can be deleted" },
        { status: 400 }
      );
    }

    // Soft delete: the row, its items and terms stay; every quotation read
    // filters deletedAt. The number is not reused.
    await prisma.quotation.update({ where: { id }, data: softDeleteData() });

    createAuditLog({
      userId: session.user.id,
      action: "DELETE",
      tableName: "Quotation",
      recordId: id,
      oldValue: existing.quotationNo,
      companyId,
    }).catch(console.error);

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Error deleting quotation:", error);
    return NextResponse.json(
      { error: "Failed to delete quotation" },
      { status: 500 }
    );
  }
}

// Statuses that MANAGEMENT/SUPER_ADMIN can edit directly (post-approval editing)
const ADMIN_EDITABLE_STATUSES = ["DRAFT", "PENDING_APPROVAL", "APPROVED", "SENT", "WON"];

// PUT — Full edit of quotation (items, terms, header fields)
export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const { authorized, session, response, companyId } = await checkAccess("quotation", "write");
    if (!authorized) return response!;

    const existing = await prisma.quotation.findFirst({
      where: { id, ...companyFilter(companyId), deletedAt: null },
      select: {
        status: true, quotationNo: true, customerId: true, currency: true,
        quotationType: true, quotationCategory: true, version: true,
        // Every field the audit diff below compares must be selected here —
        // a missing one reads as undefined and logs a phantom "change".
        items: { select: { id: true, sNo: true, slNo: true, product: true, material: true, dimStandard: true, sizeLabel: true, length: true, ends: true, uom: true, quantity: true, unitRate: true, isRegret: true, amount: true } },
        terms: { select: { id: true, termName: true, termValue: true, isIncluded: true } },
      },
    });

    if (!existing) {
      return NextResponse.json({ error: "Quotation not found" }, { status: 404 });
    }

    const userRole = session.user?.role;
    const isAdminOrMgmt = userRole === "SUPER_ADMIN" || userRole === "ADMIN" || userRole === "MANAGEMENT";

    // DRAFT: anyone with write access can edit
    // PENDING_APPROVAL, APPROVED, SENT, WON: only MANAGEMENT/ADMIN/SUPER_ADMIN
    if (existing.status === "DRAFT") {
      // allowed for all with write access
    } else if (isAdminOrMgmt && ADMIN_EDITABLE_STATUSES.includes(existing.status)) {
      // allowed for admin/management
    } else {
      return NextResponse.json(
        { error: `Cannot edit quotation in ${existing.status} status. Only management can edit post-approval quotations.` },
        { status: 400 }
      );
    }

    const body = await request.json();
    const {
      currency,
      quotationType,
      validUpto,
      buyerId,
      paymentTermsId,
      deliveryTermsId,
      deliveryPeriod,
      taxRate,
      items,
      terms,
      quotationDate,
      inquiryNo,
      inquiryDate,
      // New fields
      dealOwnerId,
      sourceTenderId: sourceTenderIdPatch,
      nextActionDate,
      kindAttention,
      remarks,
      additionalDiscount,
      rcmEnabled,
      roundOff,
      advanceToPay,
      placeOfSupplyCity,
      placeOfSupplyState,
      placeOfSupplyCountry,
    } = body;

    if (!items || items.length === 0) {
      return NextResponse.json(
        { error: "At least one item is required" },
        { status: 400 }
      );
    }

    // Validate numeric fields (rate optional at draft stage, blank saves as
    // NULL; a regretted line carries no rate and no amount by definition)
    for (let i = 0; i < items.length; i++) {
      const itemError = normalizeItemPricing(items[i]);
      if (itemError) {
        return NextResponse.json(
          { error: `Item ${i + 1}: ${itemError}` },
          { status: 400 }
        );
      }
    }

    // Price gate: an edit must not leave a post-draft quotation unpriced —
    // PENDING_APPROVAL/APPROVED/SENT/WON quotations keep every item priced.
    if (existing.status !== "DRAFT") {
      const priceError = unpricedItemsError(
        items,
        "Quotations beyond draft must have a price on every item."
      );
      if (priceError) {
        return NextResponse.json({ error: priceError }, { status: 400 });
      }
    }

    // Linked masters must be the caller's company's. An absent key is "not
    // edited" and is skipped, like an empty id.
    const isContact = !!buyerId && String(buyerId).startsWith("cc_");
    const badRef = await firstForeignRef(companyId, [
      ["Buyer", isContact ? null : buyerId, (w) => prisma.buyerMaster.count({ where: w })],
      ["Payment terms", paymentTermsId, (w) => prisma.paymentTermsMaster.count({ where: w })],
      ["Delivery terms", deliveryTermsId, (w) => prisma.deliveryTermsMaster.count({ where: w })],
      ["Deal owner", dealOwnerId, (w) => prisma.user.count({ where: w })],
      ["Tender", sourceTenderIdPatch, (w) => prisma.tender.count({ where: w })],
    ]);
    if (badRef) return notFound(badRef);

    // Resolve cc_ buyerId (from CustomerContact) to a real BuyerMaster entry
    let resolvedBuyerId = buyerId || null;
    if (isContact) {
      const contactId = String(buyerId).slice(3);
      // Only a contact of one of the caller's customers: otherwise a buyer
      // would be minted under another company's customer.
      const contact = await prisma.customerContact.findFirst({
        where: { id: contactId, customer: ownedRelation(companyId) },
      });
      if (contact) {
        let existing = await prisma.buyerMaster.findFirst({
          where: { customerId: contact.customerId, buyerName: contact.contactName },
        });
        if (!existing) {
          existing = await prisma.buyerMaster.create({
            data: {
              customerId: contact.customerId,
              buyerName: contact.contactName,
              designation: contact.designation || null,
              email: contact.email || null,
              companyId: companyId || undefined,
            },
          });
        }
        resolvedBuyerId = existing.id;
      } else {
        return NextResponse.json({ error: "Invalid buyer contact ID" }, { status: 400 });
      }
    }

    // Calculate totals
    const subtotal = items.reduce(
      (sum: number, item: any) => sum + (parseFloat(item.amount) || 0),
      0
    );
    const parsedDiscount = additionalDiscount ? parseFloat(additionalDiscount) : 0;
    const discountAmount = parsedDiscount > 0 ? (subtotal * parsedDiscount) / 100 : 0;
    const totalAfterDiscount = subtotal - discountAmount;
    const parsedTaxRate = taxRate ? parseFloat(taxRate) : 0;
    const taxAmount = (!rcmEnabled && parsedTaxRate > 0) ? (totalAfterDiscount * parsedTaxRate) / 100 : 0;
    const grandTotalBeforeRoundOff = totalAfterDiscount + taxAmount;
    const roundOffAmount = roundOff ? (Math.round(grandTotalBeforeRoundOff) - grandTotalBeforeRoundOff) : 0;
    const grandTotal = grandTotalBeforeRoundOff + roundOffAmount;
    // A blank or missing currency means "the client did not tell us", not
    // "INR" — see resolveUpdateCurrency for the incident this guards against.
    const effectiveCurrency = resolveUpdateCurrency(currency, existing.currency);
    const computedAmountInWords = numberToWords(grandTotal, effectiveCurrency);

    // Transaction: update header, delete old items/terms, create new ones
    const updated = await prisma.$transaction(async (tx) => {
      // Delete old items and terms
      await tx.quotationItem.deleteMany({ where: { quotationId: id } });
      await tx.quotationTerm.deleteMany({ where: { quotationId: id } });

      // Update quotation header and recreate items/terms
      return tx.quotation.update({
        where: { id },
        data: {
          currency: effectiveCurrency,
          // The form can change the market type, but this route used to drop it
          // silently — so a DOMESTIC switch kept its currency side-effect while
          // the header stayed EXPORT, leaving an export quotation priced in INR.
          // Persist it so the two cannot diverge.
          ...(quotationType ? { quotationType } : {}),
          ...(quotationDate ? { quotationDate: new Date(quotationDate) } : {}),
          validUpto: validUpto ? new Date(validUpto) : null,
          buyerId: resolvedBuyerId,
          inquiryNo: inquiryNo || null,
          inquiryDate: inquiryDate ? new Date(inquiryDate) : null,
          // Neither edit form carries these three, so an absent key means
          // "not edited", not "clear" — writing null here wiped values that
          // revisions had copied forward. Explicit null still clears.
          ...(paymentTermsId !== undefined ? { paymentTermsId: paymentTermsId || null } : {}),
          ...(deliveryTermsId !== undefined ? { deliveryTermsId: deliveryTermsId || null } : {}),
          ...(deliveryPeriod !== undefined ? { deliveryPeriod: deliveryPeriod || null } : {}),
          // New fields
          // Omitted key = not editing the owner; explicit null = unassign.
          ...dealOwnerPatch(dealOwnerId),
          // preparedById is deliberately NOT updatable: it records who created
          // the quotation and must survive every later edit by anyone else.
          // Who edited what is kept in the audit log below. Reassigning the
          // salesperson is what dealOwnerId is for.
          ...(sourceTenderIdPatch !== undefined ? { sourceTenderId: sourceTenderIdPatch || null } : {}),
          nextActionDate: nextActionDate ? new Date(nextActionDate) : null,
          kindAttention: kindAttention || null,
          remarks: remarks?.trim() || null,
          additionalDiscount: parsedDiscount || null,
          discountAmount: discountAmount || null,
          totalAfterDiscount: discountAmount > 0 ? totalAfterDiscount : null,
          rcmEnabled: rcmEnabled || false,
          roundOff: roundOff || false,
          roundOffAmount: roundOff ? roundOffAmount : null,
          advanceToPay: advanceToPay ? parseFloat(advanceToPay) : null,
          placeOfSupplyCity: placeOfSupplyCity || null,
          placeOfSupplyState: placeOfSupplyState || null,
          placeOfSupplyCountry: placeOfSupplyCountry || null,
          subtotal,
          taxRate: parsedTaxRate || null,
          taxAmount: taxAmount || null,
          grandTotal,
          amountInWords: computedAmountInWords,
          items: {
            create: items.map((item: any, index: number) => ({
              sNo: index + 1,
              slNo: String(item.slNo ?? "").trim().slice(0, 20) || null,
              product: item.product || null,
              material: item.material || null,
              dimStandard: item.dimStandard || null,
              additionalSpec: item.additionalSpec || null,
              sizeId: item.sizeId || null,
              sizeLabel: item.sizeLabel || null,
              sizeNPS: item.nps ? parseFloat(item.nps) : (item.sizeNPS ? parseFloat(item.sizeNPS) : null),
              schedule: item.schedule || null,
              od: item.od ? parseFloat(item.od) : null,
              wt: item.wt ? parseFloat(item.wt) : null,
              length: item.length || null,
              ends: item.ends || null,
              quantity: parseFloat(item.quantity),
              // null (not 0) when no rate was entered — 0 is a real quoted price
              unitRate: parseRate(item.unitRate),
              isRegret: !!item.isRegret,
              amount: parseFloat(item.amount) || 0,
              delivery: item.delivery || null,
              remark: item.remark || null,
              materialCodeId: item.materialCodeId || null,
              materialCodeLabel: item.materialCodeLabel || null,
              uom: item.uom || null,
              hsnCode: item.hsnCode || null,
              taxRate: item.taxRate ? parseFloat(item.taxRate) : null,
              unitWeight: item.unitWeight ? parseFloat(item.unitWeight) : null,
              totalWeightMT: item.totalWeightMT ? parseFloat(item.totalWeightMT) : null,
              materialCost: item.materialCost ? parseFloat(item.materialCost) : null,
              logisticsCost: item.logisticsCost ? parseFloat(item.logisticsCost) : null,
              inspectionCost: item.inspectionCost ? parseFloat(item.inspectionCost) : null,
              otherCosts: item.otherCosts ? parseFloat(item.otherCosts) : null,
              totalCostPerUnit: item.totalCostPerUnit ? parseFloat(item.totalCostPerUnit) : null,
              marginPercentage: item.marginPercentage ? parseFloat(item.marginPercentage) : null,
              tagNo: item.tagNo || null,
              drawingRef: item.drawingRef || null,
              itemDescription: item.itemDescription || null,
              certificateReq: item.certificateReq || null,
              itemType: item.itemType || null,
              wtType: item.wtType || null,
              tubeLength: item.tubeLength || null,
              tubeCount: item.tubeCount ? parseInt(item.tubeCount) : null,
              componentPosition: item.componentPosition || null,
              pastQuote: item.pastQuote || null,
              pastQuotePrice: item.pastQuotePrice ? parseFloat(item.pastQuotePrice) : null,
              pastPo: item.pastPo || null,
              pastPoPrice: item.pastPoPrice ? parseFloat(item.pastPoPrice) : null,
              fittingId: item.fittingId || null,
              flangeId: item.flangeId || null,
            })),
          },
          terms: {
            create: terms?.map((term: any, index: number) => ({
              termNo: index + 1,
              termName: term.termName,
              termValue: term.termValue,
              isDefault: term.isDefault ?? !term.isCustom,
              isIncluded: term.isIncluded ?? true,
              isCustom: term.isCustom ?? false,
              isHeadingEditable: term.isHeadingEditable ?? false,
            })) || [],
          },
        },
        include: {
          customer: true,
          items: { orderBy: { sNo: "asc" } },
          terms: { orderBy: { termNo: "asc" } },
        },
      });
    });

    await rememberClientItems({ customerId: updated.customerId, quotationCategory: updated.quotationCategory, items, companyId });

    // Build detailed change log for audit trail
    const changeDetails: Record<string, any> = {
      quotationNo: existing.quotationNo,
      editedInStatus: existing.status,
      itemCount: items.length,
      previousItemCount: existing.items.length,
    };

    // Track item-level changes
    const oldItemMap = new Map(existing.items.map((i: any) => [i.sNo, i]));
    const itemChanges: any[] = [];
    items.forEach((newItem: any, idx: number) => {
      const sNo = idx + 1;
      const oldItem = oldItemMap.get(sNo);
      if (oldItem) {
        const diffs: Record<string, { old: any; new: any }> = {};
        // length/ends/uom are here because the client reported lengths
        // "disappearing" — without them in the diff the audit log could not
        // prove or disprove what an edit actually changed.
        for (const field of ["slNo", "product", "material", "dimStandard", "sizeLabel", "length", "ends", "uom", "quantity", "unitRate", "isRegret", "amount"]) {
          const oldVal = String(oldItem[field] ?? "");
          const newVal = String(newItem[field] ?? "");
          if (oldVal !== newVal) {
            diffs[field] = { old: oldItem[field], new: newItem[field] };
          }
        }
        if (Object.keys(diffs).length > 0) {
          itemChanges.push({ sNo, action: "modified", changes: diffs });
        }
      } else {
        itemChanges.push({ sNo, action: "added", product: newItem.product });
      }
    });
    // Removed items
    existing.items.forEach((oldItem: any) => {
      if (oldItem.sNo > items.length) {
        itemChanges.push({ sNo: oldItem.sNo, action: "removed", product: oldItem.product });
      }
    });
    if (itemChanges.length > 0) changeDetails.itemChanges = itemChanges;

    // Track term changes
    const oldTerms = existing.terms || [];
    const newTerms = terms || [];
    const termChanges: any[] = [];
    newTerms.forEach((nt: any, idx: number) => {
      const ot = oldTerms[idx];
      if (ot) {
        if (ot.termName !== nt.termName || ot.termValue !== nt.termValue || ot.isIncluded !== (nt.isIncluded ?? true)) {
          termChanges.push({ action: "modified", termName: nt.termName, oldValue: ot.termValue, newValue: nt.termValue });
        }
      } else {
        termChanges.push({ action: "added", termName: nt.termName });
      }
    });
    oldTerms.forEach((ot: any, idx: number) => {
      if (idx >= newTerms.length) {
        termChanges.push({ action: "removed", termName: ot.termName });
      }
    });
    if (termChanges.length > 0) changeDetails.termChanges = termChanges;

    createAuditLog({
      userId: session.user.id,
      action: "UPDATE",
      tableName: "Quotation",
      recordId: id,
      oldValue: existing.status !== "DRAFT" ? `Edited in ${existing.status} status` : undefined,
      newValue: JSON.stringify(changeDetails),
      companyId,
    }).catch(console.error);

    return NextResponse.json(updated);
  } catch (error) {
    console.error("Error editing quotation:", error);
    return NextResponse.json(
      { error: "Failed to edit quotation" },
      { status: 500 }
    );
  }
}
