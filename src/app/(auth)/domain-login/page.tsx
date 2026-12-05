import type { Metadata } from "next";
import { headers } from "next/headers";
import { notFound } from "next/navigation";
import { CompanyLoginForm } from "@/components/auth/company-login-form";
import { loginCompanyBy } from "@/lib/platform/login-company";
import { isValidDomain, normalizeDomain } from "@/lib/platform/login-link";

export const dynamic = "force-dynamic";

async function companyForHost() {
  const host = normalizeDomain((await headers()).get("host"));
  return host && isValidDomain(host) ? loginCompanyBy({ customDomain: host }) : null;
}

export async function generateMetadata(): Promise<Metadata> {
  const company = await companyForHost();
  return {
    title: company ? `Sign in | ${company.companyName}` : "Sign in",
    robots: { index: false, follow: false },
  };
}

/**
 * /login on a company's custom domain. The middleware rewrites /login here
 * for any host that is not the main app's; the host picks the company.
 * Visited on a host with no company, it is a 404.
 */
export default async function DomainLoginPage() {
  const company = await companyForHost();
  if (!company) notFound();
  return <CompanyLoginForm {...company} />;
}
