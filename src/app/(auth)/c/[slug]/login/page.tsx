import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CompanyLoginForm } from "@/components/auth/company-login-form";
import { loginCompanyBy } from "@/lib/platform/login-company";
import { isValidSlug } from "@/lib/platform/login-link";

export const dynamic = "force-dynamic";

type Params = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { slug } = await params;
  const company = isValidSlug(slug) ? await loginCompanyBy({ loginSlug: slug }) : null;
  return {
    title: company ? `Sign in | ${company.companyName}` : "Sign in",
    robots: { index: false, follow: false },
  };
}

/** A company's own login page: /c/<slug>/login. Unknown slug: 404. */
export default async function CompanyLoginPage({ params }: Params) {
  const { slug } = await params;
  if (!isValidSlug(slug)) notFound();
  const company = await loginCompanyBy({ loginSlug: slug });
  if (!company) notFound();
  return <CompanyLoginForm {...company} />;
}
