import { NextResponse } from "next/server";
import { protectedRoute } from "@/server/http/route";
import type { SessionInfo } from "@/shared/contracts";

export const GET = protectedRoute(({ session }) =>
  NextResponse.json<SessionInfo>({ user: session.user, csrfToken: session.csrfToken }));
