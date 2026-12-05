import { NextResponse, type NextRequest } from "next/server";
import { currentDocsKey } from "@/lib/document/gate";
import { DOCS_COOKIE, DOCS_SESSION_MS, checkDocsPassword, safeNext, signDocsToken } from "@/lib/document/session";

/** Fixed pause on every failed attempt: slows guessing without any shared state. */
const FAIL_DELAY_MS = 1200;

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/**
 * POST /api/document/login. Plain HTML form post (no JS needed), answered
 * with a 303 back to the docs page. On success sets the signed docs cookie.
 */
export async function POST(req: NextRequest) {
  let password: unknown = null;
  let next: unknown = null;
  try {
    const form = await req.formData();
    password = form.get("password");
    next = form.get("next");
  } catch {
    // Not a form body: treated as a wrong password below.
  }
  const dest = safeNext(next);
  const back = (error: string) => {
    const url = new URL(dest, req.url);
    url.searchParams.set("error", error);
    return NextResponse.redirect(url, 303);
  };

  const key = currentDocsKey();
  if (!key) {
    await sleep(FAIL_DELAY_MS);
    return back("disabled");
  }
  if (!checkDocsPassword(typeof password === "string" ? password : null, process.env.DOCS_PASSWORD)) {
    await sleep(FAIL_DELAY_MS);
    return back("wrong");
  }

  const res = NextResponse.redirect(new URL(dest, req.url), 303);
  res.cookies.set(DOCS_COOKIE, signDocsToken(key), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: Math.floor(DOCS_SESSION_MS / 1000),
  });
  res.headers.set("Cache-Control", "no-store");
  return res;
}
