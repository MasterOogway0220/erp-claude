import { NextRequest, NextResponse } from "next/server";
import { realPrisma } from "@/lib/prisma";
import { fileIdFromPath, readStoredFile } from "@/lib/storage/files";
import { isValidSlug } from "@/lib/platform/login-link";

export const dynamic = "force-dynamic";

const IMAGE = /^image\/(png|jpeg|webp)$/;

/**
 * The logo on a company's public login page. Uploaded files are normally
 * behind auth (/api/files), and a visitor to the login page has no session.
 * This serves exactly one file: the logo the company itself set, only when it
 * is an image stored for that company. Nothing else is reachable by slug.
 */
export async function GET(_request: NextRequest, { params }: { params: Promise<{ slug: string }> }) {
  try {
    const { slug } = await params;
    if (!isValidSlug(slug)) return notFound();

    const company = await realPrisma.companyMaster.findFirst({
      where: { loginSlug: slug, deletedAt: null },
      select: { id: true, companyLogoUrl: true },
    });
    const src = company?.companyLogoUrl;
    if (!company || !src) return notFound();

    const fileId = fileIdFromPath(src);
    if (!fileId) {
      // A logo set as a plain URL (e.g. a file in /public): send the browser there.
      if (src.startsWith("/") && !src.startsWith("//")) {
        return NextResponse.redirect(new URL(src, _request.url));
      }
      return notFound();
    }

    const file = await readStoredFile(fileId);
    if (!file || !IMAGE.test(file.mimeType) || (file.companyId && file.companyId !== company.id)) {
      return notFound();
    }
    return new NextResponse(new Uint8Array(file.data), {
      headers: {
        "Content-Type": file.mimeType,
        "Content-Length": String(file.data.length),
        "X-Content-Type-Options": "nosniff",
        "Cache-Control": "public, max-age=300",
      },
    });
  } catch (error) {
    console.error("[company-logo] failed:", error);
    return notFound();
  }
}

function notFound() {
  return NextResponse.json({ error: "Not found" }, { status: 404 });
}
