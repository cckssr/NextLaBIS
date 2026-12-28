import { NextResponse, type NextRequest } from "next/server";

import { loginHref } from "@/lib/auth/returnPath";
import { PATH_HEADER, SESSION_COOKIE } from "@/lib/auth/sessionCookie";
import { getOpenbisServer } from "@/lib/openbis/getOpenbisServer";

/**
 * Runs before every page. Does nothing without openBIS. It only looks whether
 * there is a cookie; whether it is valid is checked where data is loaded
 * (`runAsUser`).
 */
export function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  if (!getOpenbisServer() || pathname === "/login") return NextResponse.next();

  const path = pathname + search;
  if (!request.cookies.has(SESSION_COOKIE))
    return NextResponse.redirect(new URL(loginHref(path), request.url));

  const headers = new Headers(request.headers);
  headers.set(PATH_HEADER, path);
  return NextResponse.next({ request: { headers } });
}

export const config = {
  // Not by a dot in the path: the code of a space can contain one.
  matcher: "/((?!api/|_next/|favicon.ico$).*)",
};
