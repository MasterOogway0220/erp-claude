import { NextResponse, type NextRequest } from "next/server";
import { DOCS_COOKIE } from "@/lib/document/session";

/** POST /api/document/logout. Clears the docs cookie and returns to the gate. */
export async function POST(req: NextRequest) {
  const res = NextResponse.redirect(new URL("/document", req.url), 303);
  res.cookies.set(DOCS_COOKIE, "", {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 0,
  });
  return res;
}
