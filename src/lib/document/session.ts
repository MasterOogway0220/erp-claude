import { createHash, createHmac } from "node:crypto";
import { secretEquals } from "@/lib/auth/secret-equal";

/**
 * Password gate for the /document site. Separate from the ERP's NextAuth
 * login: one shared password (env DOCS_PASSWORD), exchanged for a signed,
 * expiring cookie. Pure functions here; cookie I/O lives in gate.ts and the
 * login route.
 */

export const DOCS_COOKIE = "erp_docs_session";
export const DOCS_SESSION_MS = 7 * 24 * 60 * 60 * 1000;

/**
 * HMAC key derived from the password itself (plus NEXTAUTH_SECRET when set).
 * Changing DOCS_PASSWORD therefore invalidates every existing docs cookie.
 * Returns null when no password is configured: the gate fails closed.
 */
export function docsKey(password: string | undefined, extra: string | undefined): Buffer | null {
  if (!password) return null;
  return createHash("sha256").update(`erp-docs-session\0${password}\0${extra ?? ""}`).digest();
}

function mac(key: Buffer, payload: string): string {
  return createHmac("sha256", key).update(payload).digest("base64url");
}

/** Token format: "v1.<expiresAtMs>.<hmac>". */
export function signDocsToken(key: Buffer, now: number = Date.now()): string {
  const payload = `v1.${now + DOCS_SESSION_MS}`;
  return `${payload}.${mac(key, payload)}`;
}

export function verifyDocsToken(token: string | undefined, key: Buffer | null, now: number = Date.now()): boolean {
  if (!token || !key) return false;
  const parts = token.split(".");
  if (parts.length !== 3 || parts[0] !== "v1" || !/^\d{1,15}$/.test(parts[1])) return false;
  const expires = Number(parts[1]);
  if (expires <= now) return false;
  // Expiry further out than one session length cannot have come from signDocsToken.
  if (expires > now + DOCS_SESSION_MS + 60_000) return false;
  return secretEquals(parts[2], mac(key, `${parts[0]}.${parts[1]}`));
}

/**
 * Constant-time password check. Both sides are hashed first so the compare
 * does not leak the configured password's length. Unset password never matches.
 */
export function checkDocsPassword(given: string | null | undefined, expected: string | undefined): boolean {
  if (!expected || typeof given !== "string" || given.length === 0 || given.length > 512) return false;
  const h = (s: string) => createHash("sha256").update(s).digest("hex");
  return secretEquals(h(given), h(expected));
}

/** Only same-site /document paths are allowed as a post-login destination. */
export function safeNext(next: unknown): string {
  if (typeof next !== "string") return "/document";
  if (!/^\/document(\/[A-Za-z0-9\-/]*)?$/.test(next)) return "/document";
  return next;
}
