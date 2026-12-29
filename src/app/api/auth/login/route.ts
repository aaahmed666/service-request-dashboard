import { NextResponse } from "next/server";
import { publicRoute, readJson } from "@/server/http/route";
import { setSessionCookie } from "@/server/http/session-cookie";
import { credentialsSchema, type SessionInfo } from "@/shared/contracts";
import { SESSION_COOKIE } from "@/shared/session-cookie-name";

export const POST = publicRoute(async ({ request, container }) => {
  const credentials = await readJson(request, credentialsSchema);
  const { token, session } = await container.auth.login(credentials, request.cookies.get(SESSION_COOKIE)?.value);
  const response = NextResponse.json<SessionInfo>({ user: session.user, csrfToken: session.csrfToken });
  setSessionCookie(response, token, container.config);
  return response;
});
