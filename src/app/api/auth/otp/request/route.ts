import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { otpEnabled, otpRequiredFor } from "@/lib/auth/otp-policy";
import { issueOtp } from "@/lib/auth/otp";
import { COMPANY_BLOCK_MESSAGE, COMPANY_BLOCK_ERROR, companyBlockReason } from "@/lib/platform/modules";
import { companyLinkAllows } from "@/lib/platform/login-link";

// Vercel serverless: SMTP handshakes are slow, same allowance as the other
// mail routes.
export const maxDuration = 30;
export const dynamic = "force-dynamic";

// Step 1 of login: the password is checked here and, if it holds, a one-time
// code goes to the account's registered address. The session itself is still
// issued by NextAuth in step 2 — this route never logs anybody in.
export async function POST(request: NextRequest) {
  try {
    if (!otpEnabled()) {
      return NextResponse.json({ otpRequired: false });
    }

    const { email, password, companySlug } = await request.json();
    if (!email || !password) {
      return NextResponse.json({ error: "Email and password are required" }, { status: 400 });
    }

    const user = await prisma.user.findUnique({
      where: { email },
      select: {
        email: true,
        companyId: true,
        name: true,
        role: true,
        isActive: true,
        passwordHash: true,
        company: { select: { status: true, trialEndsAt: true } },
      },
    });

    // Same response whether the address is unknown, inactive, or the password
    // is wrong — otherwise this endpoint becomes a way to enumerate accounts
    // and test passwords without ever attempting a login.
    const passwordOk =
      !!user && user.isActive && (await bcrypt.compare(password, user.passwordHash));
    if (!passwordOk) {
      return NextResponse.json({ error: "Invalid credentials" }, { status: 401 });
    }

    // Same company-link rule as authorize(): no code is mailed for a sign-in
    // that could never succeed on this company's page.
    if (typeof companySlug === "string" && companySlug) {
      const linkCompany = await prisma.companyMaster.findFirst({
        where: { loginSlug: companySlug, deletedAt: null },
        select: { id: true },
      });
      if (!companyLinkAllows(user!, linkCompany?.id ?? null)) {
        return NextResponse.json({ error: "Invalid credentials" }, { status: 401 });
      }
    }

    // Same plan check as authorize(), so a blocked company is told why and is
    // not sent a code that could never be used.
    const block = user!.role === "SUPER_ADMIN" ? null : companyBlockReason(user!.company);
    if (block) {
      return NextResponse.json({ error: COMPANY_BLOCK_MESSAGE[COMPANY_BLOCK_ERROR[block]] }, { status: 403 });
    }

    // Must match authorize() exactly: telling the browser a code is needed
    // when the callback won't ask for one (or the reverse) strands the login.
    if (!otpRequiredFor(user!.role)) {
      return NextResponse.json({ otpRequired: false });
    }

    // A failure to send must not read as "code sent" — the user would sit
    // waiting for a mail that is never coming.
    const sent = await issueOtp(user!.email, user!.name);
    return NextResponse.json({ otpRequired: true, sent });
  } catch (error) {
    console.error("Error issuing login OTP:", error);
    return NextResponse.json(
      { error: "Could not send the login code. Contact your administrator." },
      { status: 500 }
    );
  }
}
