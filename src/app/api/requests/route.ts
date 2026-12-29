import { NextResponse } from "next/server";
import { protectedRoute, readQuery } from "@/server/http/route";
import { listQuerySchema, type RequestPage } from "@/shared/contracts";

export const GET = protectedRoute(({ request, container }) =>
  NextResponse.json<RequestPage>(container.requests.list(readQuery(request, listQuerySchema))));
