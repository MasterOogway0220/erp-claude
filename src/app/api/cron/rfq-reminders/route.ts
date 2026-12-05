import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { mailFrom, mailer, mailerConfigured } from "@/lib/mailer";
import { hasExpired, needsReminder } from "@/lib/purchase/rfq-reminders";
import { bearerMatches } from "@/lib/auth/secret-equal";

// Nudges vendors before an RFQ closes and marks the silent ones as no-response
// once it has. Scheduled from vercel.json; see PURCHASE MODULE WORKFLOW,
// "RFQ REMINDER SYSTEM".
export const maxDuration = 60;
export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  // Vercel sends `Authorization: Bearer $CRON_SECRET`. Without the secret set
  // the endpoint refuses outright rather than sitting open to the internet.
  const secret = process.env.CRON_SECRET;
  if (!secret) {
    return NextResponse.json({ error: "CRON_SECRET is not configured" }, { status: 503 });
  }
  if (!bearerMatches(request.headers.get("authorization"), secret)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const now = new Date();
  const reminded: string[] = [];
  const expired: string[] = [];
  const failed: string[] = [];

  try {
    // Only RFQs that are actually out and still open can have pending vendors.
    const candidates = await prisma.rFQVendor.findMany({
      where: {
        status: "PENDING",
        rfq: { status: { in: ["SENT", "PARTIALLY_RESPONDED"] } },
      },
      include: {
        vendor: { select: { name: true, email: true } },
        rfq: { select: { rfqNo: true, submissionDeadline: true, company: { select: { companyName: true } } } },
      },
    });

    for (const rv of candidates) {
      const state = {
        status: rv.status,
        sentDate: rv.sentDate,
        submissionDeadline: rv.rfq.submissionDeadline,
        lastReminderDate: rv.lastReminderDate,
      };

      if (hasExpired(state, now)) {
        await prisma.rFQVendor.update({
          where: { id: rv.id },
          data: { status: "EXPIRED" },
        });
        expired.push(`${rv.rfq.rfqNo}/${rv.vendor.name}`);
        continue;
      }

      if (!needsReminder(state, now)) continue;

      // No mail configured is a real condition, not a crash: still record the
      // expiries above, and report the reminders that could not go out.
      if (!mailerConfigured() || !rv.vendor.email) continue;

      // Claim the reminder before sending. The guard on the old lastReminderDate
      // stops an overlapping run from claiming the same row, and a failed send
      // hands the claim back, so the next run retries it.
      const claim = await prisma.rFQVendor.updateMany({
        where: { id: rv.id, lastReminderDate: rv.lastReminderDate },
        data: { reminderCount: { increment: 1 }, lastReminderDate: now },
      });
      if (claim.count === 0) continue;

      const label = `${rv.rfq.rfqNo}/${rv.vendor.name}`;
      const deadline = rv.rfq.submissionDeadline!;
      // Signed as the company that raised the RFQ, never a fixed name.
      const sender = rv.rfq.company?.companyName || "Procurement";
      try {
        await mailer().sendMail({
          from: mailFrom(sender),
          to: rv.vendor.email,
          subject: `Reminder: quotation for ${rv.rfq.rfqNo} closes ${deadline.toLocaleDateString("en-IN")}`,
          text:
            `Dear ${rv.vendor.name},\n\n` +
            `This is a reminder that our RFQ ${rv.rfq.rfqNo} closes on ` +
            `${deadline.toLocaleDateString("en-IN")}. We have not yet received your quotation.\n\n` +
            `Kindly send it before the deadline.\n\nProcurement Department\n${sender}`,
        });
        reminded.push(label);
      } catch (err: any) {
        console.error("RFQ reminder send failed:", label, err?.message || err);
        await prisma.rFQVendor.updateMany({
          where: { id: rv.id },
          data: { reminderCount: rv.reminderCount, lastReminderDate: rv.lastReminderDate },
        });
        failed.push(label);
      }
    }

    return NextResponse.json({
      checked: candidates.length,
      reminded: reminded.length,
      expired: expired.length,
      mailConfigured: mailerConfigured(),
      details: { reminded, expired, failed },
    });
  } catch (error: any) {
    console.error("RFQ reminder job failed:", error?.message || error);
    return NextResponse.json(
      { error: error?.message || "RFQ reminder job failed", reminded, expired },
      { status: 500 }
    );
  }
}
