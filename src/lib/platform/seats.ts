import { realPrisma } from "@/lib/prisma";

/**
 * User-limit check for a company's plan (`CompanyMaster.maxUsers`).
 *
 * Call before creating a user or re-activating a disabled one. Counts active,
 * non-sandbox users. A company with no limit (null, every pre-plan company
 * including NPipe) always passes.
 *
 * Reads the real tables even inside a sandbox request: the limit is a fact
 * about the customer's account, not about sandbox data.
 *
 * Returns an error message for a 403 response, or null when a seat is free.
 * Not transactional: two simultaneous creates at the last seat can both pass.
 * Acceptable for a seat count; tighten with a lock if limits become billable
 * per seat.
 */
export async function seatLimitError(companyId: string | null | undefined): Promise<string | null> {
  if (!companyId) return null;
  const company = await realPrisma.companyMaster.findUnique({
    where: { id: companyId },
    select: { maxUsers: true },
  });
  if (!company || company.maxUsers == null) return null;

  const active = await realPrisma.user.count({
    where: { companyId, isActive: true, isSandbox: false },
  });
  if (active >= company.maxUsers) {
    return `Your plan allows ${company.maxUsers} active users and all are in use. Disable a user or contact your service provider for more.`;
  }
  return null;
}
