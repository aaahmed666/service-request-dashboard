import { NextResponse } from "next/server";
import { protectedRoute } from "@/server/http/route";
import { clearSessionCookie } from "@/server/http/session-cookie";

export const POST = protectedRoute(({ container, session }) => {
  container.auth.logout(session);
  const response = new NextResponse(null, { status: 204 });
  clearSessionCookie(response, container.config);
  return response;
});
