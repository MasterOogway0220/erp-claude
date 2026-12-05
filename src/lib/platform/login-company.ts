import { realPrisma } from "@/lib/prisma";
import type { CompanyLoginProps } from "@/components/auth/company-login-form";

/**
 * What a company's public login page may show: name, logo and brand colour,
 * nothing else. realPrisma: the page is public and has no sandbox session.
 * A soft-deleted company has no login page.
 */
export async function loginCompanyBy(
  where: { loginSlug: string } | { customDomain: string }
): Promise<CompanyLoginProps | null> {
  const c = await realPrisma.companyMaster.findFirst({
    where: { ...where, deletedAt: null, loginSlug: { not: null } },
    select: { loginSlug: true, companyName: true, companyLogoUrl: true, brandColor: true },
  });
  if (!c?.loginSlug) return null;
  return {
    slug: c.loginSlug,
    companyName: c.companyName,
    logoSrc: c.companyLogoUrl ? `/api/public/company-logo/${c.loginSlug}` : null,
    brandColor: c.brandColor,
  };
}
