import { withAuth, type NextRequestWithAuth } from "next-auth/middleware";
import { getToken } from "next-auth/jwt";
import { NextResponse, type NextFetchEvent, type NextRequest } from "next/server";
import { markSandboxHeaders } from "@/lib/sandbox/headers";
import { isPrimaryHost, primaryHostsFromEnv } from "@/lib/platform/login-link";

const pages = withAuth(
  function middleware(req) {
    const token = req.nextauth.token;
    const { pathname } = req.nextUrl;

    // Super admin with no active company → force company selection first
    if (
      (token?.role as string) === "SUPER_ADMIN" &&
      !pathname.startsWith("/superadmin") &&
      !req.cookies.get("activeCompanyId")?.value
    ) {
      return NextResponse.redirect(new URL("/superadmin", req.url));
    }

    return NextResponse.next();
  },
  {
    callbacks: {
      // A blanked token ({} re-encoded after the user was deleted/deactivated)
      // still decodes truthy — require an id so those users get sent to /login.
      authorized: ({ token }) => !!token?.id,
    },
    pages: {
      signIn: "/login",
    },
  }
);

export default async function middleware(req: NextRequest, event: NextFetchEvent) {
  // API routes do their own auth; here they only get the sandbox marker.
  // Every request has any client-sent x-erp-sandbox removed, and only a
  // verified sandbox token puts it back — that header is what routes a
  // request's queries onto the sbx_* copies (src/lib/prisma.ts).
  //
  // Handled here, before withAuth: withAuth returns without calling its
  // handler for anything under /api/auth, and /api/auth is not only NextAuth
  // — change-password lives there and writes User + AuditLog, which for the
  // sandbox login must land in the copies. Identity reads that must see real
  // data (login, the session re-verify) use realPrisma explicitly.
  if (req.nextUrl.pathname.startsWith("/api/")) {
    const token = await getToken({ req });
    return NextResponse.next({ request: { headers: markSandboxHeaders(req.headers, token) } });
  }
  // /login on a company's custom domain shows that company's login page.
  // On the main app's hosts /login is untouched: the shared sign-in page.
  if (req.nextUrl.pathname === "/login") {
    const host = req.headers.get("host") ?? "";
    if (host && !isPrimaryHost(host, primaryHostsFromEnv(process.env))) {
      return NextResponse.rewrite(new URL("/domain-login", req.url));
    }
    return NextResponse.next();
  }
  // The platform console has its own sign-in page. It must be reachable while
  // signed out, and a signed-out visit to the console goes there, never to the
  // companies' /login (where a company user signing in would land in their
  // company's dashboard). The (platform) layout checks the role.
  if (req.nextUrl.pathname.startsWith("/superadmin")) {
    if (req.nextUrl.pathname === "/superadmin/login") return NextResponse.next();
    const token = await getToken({ req });
    if (!token?.id) return NextResponse.redirect(new URL("/superadmin/login", req.url));
    // Entering the console leaves any company workspace the operator had
    // opened, so the next visit to / does not drop them back into it.
    if (req.cookies.get("activeCompanyId")?.value) {
      const res = NextResponse.next();
      res.cookies.set("activeCompanyId", "", { maxAge: 0, path: "/" });
      return res;
    }
  }
  return pages(req as NextRequestWithAuth, event);
}

export const config = {
  // Every top-level folder under src/app/(dashboard) must be listed here.
  //
  // There used to be a `"/(dashboard)(.*)"` entry, which protected nothing:
  // `(dashboard)` is a Next.js *route group*, so it never appears in a URL and
  // that pattern could not match a real request. It read as "all dashboard
  // routes are covered", and six of them were not — alerts,
  // client-purchase-orders, po-acceptance, po-tracking, tenders and warehouse
  // all returned 200 to a signed-out visitor instead of redirecting to /login.
  //
  // Nothing leaked, because those pages are client components whose data comes
  // from API routes that return 401 on their own. The danger was the next
  // server component added under one of those paths, which would have read the
  // database with no session check and nothing to flag it.
  matcher: [
    // All API routes, for the sandbox marker above (not for auth).
    "/api/:path*",
    // Only for the custom-domain rewrite above; never sent through withAuth.
    "/login",
    "/",
    "/admin/:path*",
    "/alerts/:path*",
    "/client-purchase-orders/:path*",
    "/dispatch/:path*",
    "/inventory/:path*",
    "/masters/:path*",
    "/po-acceptance/:path*",
    "/po-tracking/:path*",
    "/purchase/:path*",
    "/quality/:path*",
    "/quotations/:path*",
    "/reports/:path*",
    "/sales/:path*",
    "/superadmin/:path*",
    "/tenders/:path*",
    "/warehouse/:path*",
  ],
};
