import { NextResponse } from "next/server";
import { protectedRoute } from "@/server/http/route";
import type { ServiceRequest } from "@/shared/contracts";

export const POST = protectedRoute<{ id: string }>(({ container, session, params }) =>
  NextResponse.json<ServiceRequest>(container.requests.cancel(params.id, session.user)));
