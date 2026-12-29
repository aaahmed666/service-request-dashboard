import { NextResponse, type NextRequest } from "next/server";
import { SESSION_COOKIE } from "@/shared/session-cookie-name";

/**
 * Sends visitors without a session cookie to sign in before the page loads.
 * This is convenience, not security: the API checks the session on every request.
 */
export function proxy(request: NextRequest) {
  if (request.cookies.has(SESSION_COOKIE)) return NextResponse.next();
  return NextResponse.redirect(new URL("/login", request.url));
}

export const config = { matcher: ["/", "/requests/:path*"] };
