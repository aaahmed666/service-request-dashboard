import { NextResponse } from "next/server";
import { protectedRoute } from "@/server/http/route";
import type { ProviderList } from "@/shared/contracts";

export const GET = protectedRoute(({ container }) =>
  NextResponse.json<ProviderList>({ items: container.providers.list(), serverTime: new Date().toISOString() }));
