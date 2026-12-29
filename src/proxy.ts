import { NextResponse, type NextRequest } from "next/server";
import { ROUTES, SESSION_COOKIE } from "@/shared/constants";

/**
 * Sends visitors without a session cookie to sign in before the page loads.
 * This is convenience, not security: the API checks the session on every request.
 */
export function proxy(request: NextRequest) {
  if (request.cookies.has(SESSION_COOKIE)) return NextResponse.next();
  return NextResponse.redirect(new URL(ROUTES.login, request.url));
}

// Next.js reads this while building and accepts only literal values here, so it cannot use ROUTES.
export const config = { matcher: ["/", "/requests/:path*"] };
