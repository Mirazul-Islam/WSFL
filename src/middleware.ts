import { NextResponse, type NextRequest } from "next/server";
import { SESSION_COOKIE, verifySession } from "@/lib/session";

/** First line of defence; every page/action re-checks the role against the database. */
export async function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;
  const s = await verifySession(req.cookies.get(SESSION_COOKIE)?.value);
  const login = new URL("/login", req.url);
  login.searchParams.set("next", pathname);

  if (!s) return NextResponse.redirect(login);
  if (pathname.startsWith("/admin") && s.role !== "admin") {
    return NextResponse.redirect(new URL(s.role === "referee" ? "/referee" : "/", req.url));
  }
  if (pathname.startsWith("/referee") && !["admin", "referee"].includes(s.role)) {
    return NextResponse.redirect(new URL("/", req.url));
  }
  return NextResponse.next();
}

export const config = { matcher: ["/admin/:path*", "/referee/:path*"] };
