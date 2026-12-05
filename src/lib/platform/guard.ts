import { getServerSession, type Session } from "next-auth";
import { NextResponse } from "next/server";
import { authOptions } from "@/lib/auth";

type GuardResult =
  | { ok: true; session: Session }
  | { ok: false; response: NextResponse };

/**
 * Gate for every /api/superadmin/* route: the platform console is for the
 * SaaS operator only. Deliberately does not go through checkAccess(), whose
 * company resolution is tenant-scoped; platform routes read across companies
 * on purpose and must never inherit an active-company cookie.
 *
 * A sandbox session is refused even if its role is SUPER_ADMIN: platform
 * queries run on the real tables, which a sandbox login must never reach.
 */
export async function requireSuperAdmin(): Promise<GuardResult> {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return { ok: false, response: NextResponse.json({ error: "Unauthorized" }, { status: 401 }) };
  }
  if (session.user.role !== "SUPER_ADMIN" || session.user.isSandbox) {
    return { ok: false, response: NextResponse.json({ error: "Super Admin only" }, { status: 403 }) };
  }
  return { ok: true, session };
}
