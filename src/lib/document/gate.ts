import { cookies } from "next/headers";
import { DOCS_COOKIE, docsKey, verifyDocsToken } from "./session";

export type DocsAccess = "ok" | "locked" | "disabled";

/** The key for the configured password, or null when DOCS_PASSWORD is unset. */
export function currentDocsKey(): Buffer | null {
  return docsKey(process.env.DOCS_PASSWORD, process.env.NEXTAUTH_SECRET);
}

/**
 * Server-side check every /document page and /api/document route runs.
 * "disabled" means no password is configured: nobody gets in.
 */
export async function docsAccess(): Promise<DocsAccess> {
  const key = currentDocsKey();
  if (!key) return "disabled";
  const jar = await cookies();
  return verifyDocsToken(jar.get(DOCS_COOKIE)?.value, key) ? "ok" : "locked";
}

/**
 * Page-level re-check. The layout already swaps in the password form, but
 * each page checks again so its content is never rendered into a response
 * for a visitor without the cookie, whatever the layout does.
 */
export async function docsAuthed(): Promise<boolean> {
  return (await docsAccess()) === "ok";
}
