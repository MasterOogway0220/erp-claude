import { prisma } from "@/lib/prisma";
import { fileIdFromPath, readStoredFile } from "@/lib/storage/files";

/**
 * The letterhead of a printed document: the company that issues it.
 *
 * Every PDF and document email used to carry its own hard-coded copy of
 * NPipe's name, address and contact details as a fallback, and the dispatch
 * dossier printed NPipe's details unconditionally. With the ERP sold to many
 * companies, each document must carry the issuing company's own details and
 * logo, so they all load it here.
 */

export type PdfCompany = NonNullable<Awaited<ReturnType<typeof findCompany>>>;

function findCompany(companyId: string) {
  return prisma.companyMaster.findFirst({ where: { id: companyId, deletedAt: null } });
}

/**
 * Loads the company with its logos ready for a renderer, or null when there
 * is no company (the route should answer 404).
 *
 * Logos uploaded through the app live at `/api/files/<id>`, which requires a
 * signed-in session. react-pdf fetches images over HTTP without the user's
 * cookie, so those logos used to come back 401 and silently not print. They
 * are read straight from storage instead and embedded as data URIs, only when
 * the stored file belongs to this company (or has no company, for logos
 * uploaded before uploads were stamped). Other site-relative paths become
 * absolute against `origin`; absolute URLs pass through.
 */
export async function loadPdfCompany(
  companyId: string | null | undefined,
  origin: string
): Promise<PdfCompany | null> {
  if (!companyId) return null;
  const company = await findCompany(companyId);
  if (!company) return null;
  const [companyLogoUrl, isoLogoUrl] = await Promise.all([
    resolveImage(company.companyLogoUrl, companyId, origin),
    resolveImage(company.isoLogoUrl, companyId, origin),
  ]);
  return { ...company, companyLogoUrl, isoLogoUrl };
}

export async function resolveImage(
  src: string | null | undefined,
  companyId: string,
  origin: string
): Promise<string | null> {
  if (!src) return null;
  const fileId = fileIdFromPath(src);
  if (fileId) {
    try {
      const file = await readStoredFile(fileId);
      if (!file || (file.companyId && file.companyId !== companyId)) return null;
      if (!file.mimeType.startsWith("image/")) return null;
      return `data:${file.mimeType};base64,${file.data.toString("base64")}`;
    } catch (err) {
      console.error("[pdf] logo read failed:", err);
      return null;
    }
  }
  if (src.startsWith("/")) return `${origin}${src}`;
  return src;
}

/** "Line 1, Line 2, City - 400001, State, Country", skipping blanks. */
export function companyAddressLine(c: {
  regAddressLine1?: string | null;
  regAddressLine2?: string | null;
  regCity?: string | null;
  regPincode?: string | null;
  regState?: string | null;
  regCountry?: string | null;
}): string {
  const city = [c.regCity, c.regPincode].filter(Boolean).join(" - ");
  return [c.regAddressLine1, c.regAddressLine2, city, c.regState, c.regCountry].filter(Boolean).join(", ");
}

/** "Tel: ... | email | website", skipping blanks. */
export function companyContactLine(c: {
  telephoneNo?: string | null;
  email?: string | null;
  website?: string | null;
}): string {
  return [c.telephoneNo ? `Tel: ${c.telephoneNo}` : null, c.email, c.website].filter(Boolean).join(" | ");
}

/** The three-line letterhead the dossier and bundle print. */
export function dossierLetterhead(c: PdfCompany) {
  return {
    companyName: c.companyName,
    address: companyAddressLine(c),
    contact: companyContactLine(c),
  };
}

export function companyNotFound() {
  return Response.json({ error: "Company not found" }, { status: 404 });
}

/** For company details interpolated into email HTML. */
export function escapeHtml(str: string | null | undefined): string {
  return (str ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}
