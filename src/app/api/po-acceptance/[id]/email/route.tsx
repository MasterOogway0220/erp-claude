import { NextRequest, NextResponse } from "next/server";
import { checkAccess } from "@/lib/rbac";
import { loadPdfCompany, companyNotFound } from "@/lib/pdf/company";
import { prisma } from "@/lib/prisma";
import { createAuditLog } from "@/lib/audit";
import { generatePOAcceptanceLetterHtml } from "@/lib/pdf/po-acceptance-template";
import { LETTER_INCLUDE, letterData } from "@/lib/po-acceptance/letter";
import nodemailer from "nodemailer";
import type { SendMailOptions } from "nodemailer";
import { mailFrom, mailer } from "@/lib/mailer";

export const maxDuration = 30;
export const dynamic = "force-dynamic";

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const { authorized, session, response, companyId } = await checkAccess("poAcceptance", "write");
    if (!authorized) return response!;
    if (!companyId) return NextResponse.json({ error: "Not found" }, { status: 404 });

    const body = await request.json();
    const { to, cc, subject, message } = body;

    if (!to) {
      return NextResponse.json({ error: "Recipient email is required" }, { status: 400 });
    }

    // Check SMTP configuration
    if (!process.env.SMTP_USER || !process.env.SMTP_PASS) {
      return NextResponse.json(
        { error: "Email not configured. Please set SMTP environment variables." },
        { status: 500 }
      );
    }

    const acceptance = await prisma.pOAcceptance.findFirst({
      where: { id, companyId },
      include: LETTER_INCLUDE,
    });

    if (!acceptance) {
      return NextResponse.json({ error: "PO Acceptance not found" }, { status: 404 });
    }

    if (acceptance.status !== "ISSUED") {
      return NextResponse.json({ error: "Can only email issued acceptances" }, { status: 400 });
    }

    const cpo = acceptance.clientPurchaseOrder;
    // The logo is made absolute here: a relative src is a broken image in mail.
    const issuer = await loadPdfCompany(companyId, request.nextUrl.origin);
    if (!issuer) return companyNotFound();
    const { data, company: companyInfo } = letterData(acceptance, request.nextUrl.origin, issuer);

    // Generate acceptance letter HTML
    const letterHtml = generatePOAcceptanceLetterHtml(data, companyInfo);

    // Compose email
    const emailSubject = subject || `PO Acceptance: ${acceptance.acceptanceNo} | ${companyInfo.companyName}`;
    const emailHtml = `
      <div style="font-family: Arial, sans-serif; max-width: 700px; margin: 0 auto;">
        <h2 style="color: #1e293b;">PO Acceptance: ${acceptance.acceptanceNo}</h2>
        <p>Dear ${cpo.customer.contactPerson || "Sir/Madam"},</p>
        <p>${message || "Please find below our Purchase Order Acceptance for your reference."}</p>

        <div style="margin: 24px 0; border: 1px solid #e2e8f0; border-radius: 4px; overflow: hidden;">
          ${letterHtml}
        </div>

        <p>Should you have any queries, please feel free to contact us.</p>
        <p>Best regards,<br>
        <strong>${companyInfo.companyName}</strong><br>
        ${companyInfo.email || ""}<br>
        ${companyInfo.telephoneNo || ""}</p>

        <hr style="margin: 30px 0; border: none; border-top: 1px solid #e2e8f0;">
        <p style="font-size: 11px; color: #94a3b8;">
          This is a computer generated document. For any discrepancies, please contact us directly.
        </p>
      </div>
    `;

    // Create transporter
    const transporter = mailer();

    const mailOptions: SendMailOptions = {
      from: mailFrom(companyInfo.companyName),
      to,
      subject: emailSubject,
      html: emailHtml,
    };
    if (cc && cc.trim()) {
      mailOptions.cc = cc;
    }

    // A second send to the same address and subject within a minute is almost
    // always a double-click or a retry. Refuse it rather than mail the customer twice.
    const recentSend = await prisma.pOAcceptanceEmailLog.findFirst({
      where: { poAcceptanceId: id, sentTo: to, subject: emailSubject, status: "SUCCESS", sentAt: { gte: new Date(Date.now() - 60_000) } },
      select: { id: true },
    });
    if (recentSend) {
      return NextResponse.json({ error: "This email was just sent to the same address. Wait a minute before sending it again." }, { status: 409 });
    }

    // Send
    try {
      await transporter.sendMail(mailOptions);
    } catch (sendError: any) {
      try {
        await prisma.pOAcceptanceEmailLog.create({
          data: {
            poAcceptanceId: id,
            sentTo: to,
            sentCc: cc || null,
            subject: emailSubject,
            messageBody: emailHtml,
            sentById: session?.user?.id || null,
            status: "FAILED",
            errorMessage: sendError?.message || "Unknown error",
          },
        });
      } catch (logErr) {
        console.error("Failed to log email failure:", logErr);
      }
      console.error("Error sending email:", sendError?.message || sendError);
      return NextResponse.json(
        { error: sendError?.message || "Failed to send email. Please check SMTP configuration." },
        { status: 500 }
      );
    }

    // Log success
    try {
      await prisma.pOAcceptanceEmailLog.create({
        data: {
          poAcceptanceId: id,
          sentTo: to,
          sentCc: cc || null,
          subject: emailSubject,
          messageBody: emailHtml,
          sentById: session?.user?.id || null,
          status: "SUCCESS",
        },
      });
    } catch (logErr) {
      console.error("Failed to log successful email:", logErr);
    }

    createAuditLog({
      userId: session?.user?.id,
      action: "EMAIL_SENT",
      tableName: "POAcceptance",
      recordId: id,
      newValue: JSON.stringify({ to, cc: cc || null, subject: emailSubject }),
    }).catch((err) => console.error("Failed to create audit log:", err));

    return NextResponse.json({ success: true, message: "PO Acceptance letter sent successfully" });
  } catch (error: any) {
    console.error("Error in PO acceptance email route:", error?.message || error);
    return NextResponse.json({ error: error?.message || "Failed to send email" }, { status: 500 });
  }
}
