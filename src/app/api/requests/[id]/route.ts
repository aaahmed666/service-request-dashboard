import { NextResponse } from "next/server";
import { protectedRoute } from "@/server/http/route";
import type { ServiceRequest } from "@/shared/contracts";

export const GET = protectedRoute<{ id: string }>(({ container, params }) =>
  NextResponse.json<ServiceRequest>(container.requests.get(params.id)));
