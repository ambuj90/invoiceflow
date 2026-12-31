import { NextResponse, type NextRequest } from "next/server";
import { SESSION_COOKIE, verifySession } from "@/lib/auth/token";

const APP_PATHS = ["/dashboard", "/invoices", "/estimates", "/customers", "/products", "/payments", "/settings"];
// Not /reset-password: someone with the demo open must still be able to use their link.
const AUTH_PAGES = ["/login", "/register", "/forgot-password"];

/**
 * Fast gate in front of the app: checks the session cookie's signature only.
 * Every API route re-checks the session against the database as well.
 */
export async function proxy(req: NextRequest) {
  const { pathname, search } = req.nextUrl;
  const session = await verifySession(req.cookies.get(SESSION_COOKIE)?.value);

  if (APP_PATHS.some((p) => pathname === p || pathname.startsWith(`${p}/`)) && !session) {
    const url = new URL("/login", req.url);
    url.searchParams.set("next", pathname + search);
    return NextResponse.redirect(url);
  }
  if (AUTH_PAGES.some((p) => pathname === p) && session) {
    return NextResponse.redirect(new URL("/dashboard", req.url));
  }
  return NextResponse.next();
}

export const config = {
  matcher: [
    "/dashboard/:path*",
    "/invoices/:path*",
    "/estimates/:path*",
    "/customers/:path*",
    "/products/:path*",
    "/payments/:path*",
    "/settings/:path*",
    "/login",
    "/register",
    "/forgot-password",
  ],
};
